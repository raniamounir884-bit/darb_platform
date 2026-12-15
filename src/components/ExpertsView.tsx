import { useCallback, useEffect, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, MessageSquare, Search, ShieldCheck, Star, User, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { DEMO_EXPERTS, filterDemoExperts } from '../lib/demoData';
import { CONSULTATION_STATUS_LABELS, formatIQD } from '../lib/format';
import { IRAQI_GOVERNORATES, JOB_CATEGORIES, type Consultation, type UserProfile } from '../types';

interface ExpertsViewProps {
  currentUser: UserProfile | null;
  onRequireAuth: () => void;
  onMessageUser: (userId: string) => void;
}

export function ExpertsView({ currentUser, onRequireAuth, onMessageUser }: ExpertsViewProps) {
  const [subTab, setSubTab] = useState<'directory' | 'consultations'>('directory');
  const [query, setQuery] = useState('');
  const [governorate, setGovernorate] = useState('الكل');
  const [specialty, setSpecialty] = useState('الكل');

  const [experts, setExperts] = useState<UserProfile[]>(() => DEMO_EXPERTS);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [localConsultations, setLocalConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(false);

  const [backendOnline, setBackendOnline] = useState(true);
  const [usingDemoExperts, setUsingDemoExperts] = useState(false);
  const hasLiveExpertsRef = useRef<boolean | null>(null);

  const [bookingExpert, setBookingExpert] = useState<UserProfile | null>(null);
  const [topic, setTopic] = useState('');
  const [date, setDate] = useState('2026-12-22');
  const [time, setTime] = useState('18:00');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const fetchExperts = useCallback(async () => {
    setLoading(true);
    const hasFilters = Boolean(query.trim() || governorate !== 'الكل' || specialty !== 'الكل');

    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (governorate !== 'الكل') params.set('governorate', governorate);
      if (specialty !== 'الكل') params.set('specialty', specialty);
      const res = await apiFetch<{ experts: UserProfile[] }>(`/api/experts?${params.toString()}`);
      setBackendOnline(true);

      if (res.experts.length > 0) {
        hasLiveExpertsRef.current = true;
        setUsingDemoExperts(false);
        setExperts(res.experts);
      } else if (!hasFilters) {
        hasLiveExpertsRef.current = false;
        setUsingDemoExperts(true);
        setExperts(DEMO_EXPERTS);
      } else {
        if (hasLiveExpertsRef.current === null) {
          try {
            const unfiltered = await apiFetch<{ experts: UserProfile[] }>('/api/experts');
            hasLiveExpertsRef.current = unfiltered.experts.length > 0;
          } catch {
            hasLiveExpertsRef.current = false;
          }
        }
        if (hasLiveExpertsRef.current === false) {
          setUsingDemoExperts(true);
          setExperts(filterDemoExperts(DEMO_EXPERTS, { q: query, governorate, specialty }));
        } else {
          setUsingDemoExperts(false);
          setExperts([]);
        }
      }
    } catch {
      setBackendOnline(false);
      setUsingDemoExperts(true);
      setExperts(filterDemoExperts(DEMO_EXPERTS, { q: query, governorate, specialty }));
    } finally {
      setLoading(false);
    }
  }, [query, governorate, specialty]);

  const fetchConsultations = useCallback(async () => {
    if (!currentUser || !backendOnline || usingDemoExperts) {
      setConsultations(localConsultations);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ consultations: Consultation[] }>('/api/consultations');
      setConsultations(res.consultations);
    } catch {
      setConsultations(localConsultations);
    } finally {
      setLoading(false);
    }
  }, [currentUser, backendOnline, usingDemoExperts, localConsultations]);

  useEffect(() => {
    if (subTab === 'consultations') {
      fetchConsultations();
    } else {
      fetchExperts();
    }
  }, [subTab, fetchExperts, fetchConsultations]);

  const showcaseMode = usingDemoExperts || !backendOnline || !currentUser;

  async function handleBookSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingExpert) return;
    setSubmitting(true);
    setFeedback(null);

    const createLocalBooking = () => {
      const newConsult: Consultation = {
        id: `demo_consult_${Date.now()}`,
        seeker_id: currentUser?.id || 'demo_user',
        expert_id: bookingExpert.id,
        expert_name: bookingExpert.name,
        expert_title: bookingExpert.title,
        expert_avatar: bookingExpert.avatar_url,
        topic,
        scheduled_date: date,
        scheduled_time: time,
        notes,
        fee_iqd: bookingExpert.consultation_fee_iqd,
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      setLocalConsultations((prev) => [newConsult, ...prev]);
      setConsultations((prev) => [newConsult, ...prev]);
      setBookingExpert(null);
      setTopic('');
      setNotes('');
      setFeedback({ type: 'ok', text: 'تم إرسال طلب الاستشارة بنجاح. يمكنك متابعته في تبويب جلساتي.' });
    };

    if (showcaseMode) {
      createLocalBooking();
      setSubmitting(false);
      return;
    }

    try {
      await apiFetch('/api/consultations', {
        method: 'POST',
        body: JSON.stringify({
          expert_id: bookingExpert.id,
          topic,
          scheduled_date: date,
          scheduled_time: time,
          notes,
        }),
      });
      setBookingExpert(null);
      setTopic('');
      setNotes('');
      setFeedback({ type: 'ok', text: 'تم إرسال طلب الاستشارة بنجاح. يمكنك متابعته في تبويب جلساتي.' });
    } catch (err) {
      if (!backendOnline || usingDemoExperts) {
        createLocalBooking();
      } else {
        setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'تعذر حجز الاستشارة.' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateStatus(id: string, status: 'confirmed' | 'completed' | 'cancelled') {
    if (showcaseMode) {
      setLocalConsultations((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      setConsultations((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      return;
    }
    try {
      await apiFetch(`/api/consultations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setConsultations((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    } catch {
      // ignore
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
            onClick={() => {
              if (!currentUser && backendOnline && !usingDemoExperts) {
                onRequireAuth();
                return;
              }
              setSubTab('consultations');
            }}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'consultations' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
            }`}
          >
            جلساتي الاستشارية
          </button>
        </div>
      </div>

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

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
              ))}
            </div>
          ) : experts.length === 0 ? (
            <div className="darb-card rounded-2xl p-10 text-center space-y-3">
              <p className="text-base font-bold text-[#102C25]">لم يتم العثور على خبراء مطابقين</p>
              <p className="text-sm text-[#77766C]">جرّب تعديل خيارات التخصص أو المحافظة.</p>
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

                  <div className="pt-4 border-t border-[#EEE8DC] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[#77766C]">رسوم الجلسة الواحدة</p>
                      <p className="text-base font-bold text-[#173D32] font-mono-num">
                        {formatIQD(expert.consultation_fee_iqd)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) {
                            if (!backendOnline || usingDemoExperts) {
                              setFeedback({
                                type: 'ok',
                                text: `تواصل مهني مع ${expert.name} (${expert.governorate}) — استخدم زر "طلب استشارة" لحجز موعدك مباشرة.`,
                              });
                            } else {
                              onRequireAuth();
                            }
                            return;
                          }
                          onMessageUser(expert.id);
                        }}
                        className="min-h-[44px] px-3.5 rounded-xl border border-[#79543B] bg-[#EEE8DC]/60 hover:bg-[#79543B] hover:text-white text-xs font-semibold text-[#4B3428] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>مراسلة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser && backendOnline && !usingDemoExperts) {
                            onRequireAuth();
                            return;
                          }
                          setBookingExpert(expert);
                        }}
                        className="min-h-[44px] px-4 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>طلب استشارة</span>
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
                      <span className="font-bold text-[#173D32] font-mono-num">{formatIQD(c.fee_iqd)}</span>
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
                        onClick={() => handleUpdateStatus(c.id, 'confirmed')}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تأكيد الموعد</span>
                      </button>
                    )}

                    {isExpertViewing && c.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(c.id, 'completed')}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#285746] hover:bg-[#173D32] text-white text-xs font-semibold transition-colors"
                      >
                        إتمام الجلسة
                      </button>
                    )}

                    {(c.status === 'pending' || c.status === 'confirmed') && (
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(c.id, 'cancelled')}
                        className="min-h-[40px] px-3 rounded-xl border border-[#E5DED1] text-xs font-medium text-[#79543B] hover:bg-[#EEE8DC] transition-colors"
                      >
                        إلغاء
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onMessageUser(partnerId)}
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

      {/* Book Consultation Modal */}
      {bookingExpert && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#102C25]/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E5DED1] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 bg-[#102C25] text-white">
              <div>
                <h3 className="text-lg font-bold">حجز استشارة مهنية</h3>
                <p className="text-xs text-[#D8C3A5] mt-0.5">
                  مع {bookingExpert.name} · الرسوم:{' '}
                  <span className="font-mono-num font-bold text-[#B69A68]">
                    {formatIQD(bookingExpert.consultation_fee_iqd)}
                  </span>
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

            <form onSubmit={handleBookSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4B3428] mb-1">موضوع الاستشارة</label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="مثال: مراجعة السيرة الذاتية وخطة التطوير المهني"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#4B3428] mb-1">التاريخ المقترح</label>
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
                <label className="block text-xs font-medium text-[#4B3428] mb-1">ملاحظات إضافية (اختياري)</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="اذكر أي تفاصيل تساعد الخبير في التحضير للجلسة..."
                  className="w-full p-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white font-semibold text-sm transition-colors disabled:opacity-60"
              >
                {submitting ? 'جاري إرسال الطلب...' : 'تأكيد طلب الاستشارة'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
