import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Briefcase, MapPin, ShieldCheck, Star, UserCheck } from 'lucide-react';
import { formatIQD, formatRelativeTimeAr, formatSalaryRangeIQD } from '../lib/format';
import {
  fetchLiveExpertsFromSupabase,
  fetchLiveJobsFromSupabase,
  getSupabaseConfigError,
  subscribeToSupabaseTable,
} from '../lib/supabase';
import type { JobListing, UserProfile } from '../types';

interface HomeViewProps {
  currentUser: UserProfile | null;
  onNavigateTab: (tab: string) => void;
  onSelectJob: (jobId: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export function HomeView({ currentUser, onNavigateTab, onSelectJob, onOpenAuth }: HomeViewProps) {
  const [highlights, setHighlights] = useState({ jobsCount: 0, expertsCount: 0, employersCount: 0 });
  const [featuredJobs, setFeaturedJobs] = useState<JobListing[]>([]);
  const [featuredExperts, setFeaturedExperts] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);

  const loadFromSupabase = useCallback(async () => {
    const configErr = getSupabaseConfigError();
    if (configErr) {
      setErrorMsg(configErr);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    const [jobsResult, expertsResult] = await Promise.allSettled([
      fetchLiveJobsFromSupabase(),
      fetchLiveExpertsFromSupabase(),
    ]);

    const errors: string[] = [];
    let nextJobsCount = 0;
    let nextExpertsCount = 0;
    let nextEmployersCount = 0;

    if (jobsResult.status === 'fulfilled') {
      const liveJobs = jobsResult.value;
      setFeaturedJobs(liveJobs.slice(0, 4));
      nextJobsCount = liveJobs.length;
      const uniqueCompanies = new Set(liveJobs.map((j) => j.company_name).filter(Boolean));
      nextEmployersCount = uniqueCompanies.size;
    } else {
      setFeaturedJobs([]);
      errors.push(jobsResult.reason instanceof Error ? jobsResult.reason.message : 'فشل قراءة الوظائف.');
    }

    if (expertsResult.status === 'fulfilled') {
      const liveExperts = expertsResult.value;
      setFeaturedExperts(liveExperts.slice(0, 3));
      nextExpertsCount = liveExperts.length;
    } else {
      setFeaturedExperts([]);
      errors.push(expertsResult.reason instanceof Error ? expertsResult.reason.message : 'فشل قراءة الخبراء.');
    }

    setHighlights({
      jobsCount: nextJobsCount,
      expertsCount: nextExpertsCount,
      employersCount: nextEmployersCount,
    });

    if (errors.length > 0) {
      setErrorMsg(errors.join(' · '));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadFromSupabase();
    const unsubJobs = subscribeToSupabaseTable('jobs', () => void loadFromSupabase());
    const unsubExperts = subscribeToSupabaseTable('experts', () => void loadFromSupabase());
    const onFocus = () => void loadFromSupabase();
    window.addEventListener('focus', onFocus);

    return () => {
      unsubJobs();
      unsubExperts();
      window.removeEventListener('focus', onFocus);
    };
  }, [loadFromSupabase]);

  return (
    <div className="space-y-10">
      {/* Hero & Onboarding Anchor */}
      <section className="rounded-3xl overflow-hidden bg-[#102C25] text-[#F7F4ED] border border-[#285746]/50 shadow-[0_8px_28px_rgba(16,44,37,0.12)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-5">
          <p className="text-xs font-semibold text-[#D8C3A5] tracking-wide">
            منصة المسار المهني الأولى في العراق · بالعملة العراقية (د.ع)
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.2] text-white">
            ارسم مسارك المهني بثقة بين كبرى الشركات وخبراء العراق
          </h1>
          <p className="text-sm sm:text-base text-[#D8C3A5]/90 leading-relaxed max-w-xl">
            تواصل مباشرة مع أصحاب العمل في بغداد والبصرة وأربيل وكافة المحافظات، ارفع سيرتك الذاتية، واحجز جلسات إرشاد مهني مع مستشارين معتمدين.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigateTab('jobs')}
              className="min-h-[48px] px-6 rounded-xl bg-[#173D32] hover:bg-[#285746] border border-[#B69A68]/45 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-sm"
            >
              <span>تصفح الوظائف المتاحة</span>
              <ArrowLeft className="w-4 h-4 text-[#B69A68]" />
            </button>

            {!currentUser ? (
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="min-h-[48px] px-5 rounded-xl bg-[#79543B] hover:bg-[#4B3428] text-white text-sm font-semibold transition-colors"
              >
                إنشاء حساب مجاني
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigateTab('experts')}
                className="min-h-[48px] px-5 rounded-xl bg-[#79543B] hover:bg-[#4B3428] text-white text-sm font-semibold transition-colors"
              >
                استشارة خبير مهني
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-[380px]">
          {!heroImgError ? (
            <img
              src="/src/assets/images/darb_onboarding_hero_1797349525122.jpg"
              alt="مساحة عمل حديثة في بغداد تطل على أفق المدينة"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#173D32] to-[#102C25] flex items-center justify-center p-8">
              <Briefcase className="w-16 h-16 text-[#D8C3A5]/30" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#102C25]/85 via-transparent to-transparent lg:bg-gradient-to-l lg:from-[#102C25] lg:via-[#102C25]/30 lg:to-transparent" />
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-[#79543B]/10 border border-[#79543B]/35 text-[#4B3428] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#79543B] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">تعذر الاتصال بقاعدة بيانات Supabase</p>
              <p className="text-xs mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadFromSupabase()}
            className="min-h-[38px] px-4 rounded-xl bg-[#79543B] hover:bg-[#4B3428] text-white text-xs font-semibold shrink-0 self-start sm:self-center transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* Adjacent Proof & Platform Metrics Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="darb-card rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#77766C]">وظائف نشطة حالياً</p>
            <p className="text-2xl font-bold text-[#173D32] tabular-nums mt-1">
              {loading ? '...' : highlights.jobsCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#EEE8DC] flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-[#79543B]" />
          </div>
        </div>
        <div className="darb-card rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#77766C]">خبراء ومستشارون مهنيون</p>
            <p className="text-2xl font-bold text-[#173D32] tabular-nums mt-1">
              {loading ? '...' : highlights.expertsCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#EEE8DC] flex items-center justify-center">
            <UserCheck className="w-5 h-5 text-[#79543B]" />
          </div>
        </div>
        <div className="darb-card rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#77766C]">شركات ومؤسسات عراقية</p>
            <p className="text-2xl font-bold text-[#173D32] tabular-nums mt-1">
              {loading ? '...' : highlights.employersCount}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#EEE8DC] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-[#B69A68]" />
          </div>
        </div>
      </section>

      {/* Interactive Onboarding 3-Step Guide */}
      <section className="bg-[#EEE8DC] rounded-3xl border border-[#E5DED1] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#102C25]">كيف تبدأ رحلتك عبر درب؟</h2>
            <p className="text-xs text-[#4B3428] mt-1">اختر الخطوة للتعرف على المزايا والانتقال المباشر</p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#F7F4ED] border border-[#E5DED1] rounded-xl self-start">
            {['01. الملف والسيرة', '02. الوظائف', '03. الخبراء'].map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setOnboardingStep(idx)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  onboardingStep === idx ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#77766C] hover:text-[#252D27]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: '01. أنشئ ملفك وسيرتك الذاتية',
              desc: 'سجّل كباحث عن عمل أو خبير أو صاحب عمل، وارفع سيرتك الذاتية بصيغة PDF لتكون جاهزة للتقديم الفوري.',
              cta: currentUser ? 'إدارة الملف الشخصي' : 'إنشاء حساب الآن',
              action: () => (currentUser ? onNavigateTab('profile') : onOpenAuth('register')),
            },
            {
              step: '02. ابحث في محافظات العراق',
              desc: 'استخدم فلاتر المحافظة ونمط العمل والراتب بالدينار العراقي للوصول إلى الفرص الأنسب لمهاراتك.',
              cta: 'تصفح الوظائف',
              action: () => onNavigateTab('jobs'),
            },
            {
              step: '03. استشر وتواصل مباشرة',
              desc: 'احجز جلسات إرشاد مهني مع خبراء موثقين وتابع حالة طلباتك عبر الرسائل الفورية والإشعارات.',
              cta: 'استعراض الخبراء',
              action: () => onNavigateTab('experts'),
            },
          ].map((item, idx) => {
            const active = onboardingStep === idx;
            return (
              <div
                key={item.step}
                onClick={() => setOnboardingStep(idx)}
                className={`p-5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-4 bg-white ${
                  active
                    ? 'border-[#173D32] shadow-[0_6px_20px_rgba(23,61,50,0.08)]'
                    : 'border-[#E5DED1] hover:border-[#D8C3A5]'
                }`}
              >
                <div className="space-y-2">
                  <h3 className={`text-base font-bold ${active ? 'text-[#173D32]' : 'text-[#4B3428]'}`}>
                    {item.step}
                  </h3>
                  <p className="text-sm text-[#252D27] leading-relaxed">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    item.action();
                  }}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold self-start transition-colors ${
                    active
                      ? 'bg-[#173D32] text-white hover:bg-[#102C25]'
                      : 'bg-[#EEE8DC] text-[#4B3428] hover:bg-[#D8C3A5]/60'
                  }`}
                >
                  {item.cta} ←
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#102C25]">أحدث الفرص الوظيفية</h2>
            <p className="text-xs text-[#77766C] mt-0.5">فرص عمل محدثة من شركات عراقية موثوقة</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('jobs')}
            className="min-h-[40px] px-3 text-sm font-semibold text-[#79543B] hover:text-[#4B3428] hover:underline whitespace-nowrap"
          >
            عرض كل الوظائف
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
            ))}
          </div>
        ) : featuredJobs.length === 0 ? (
          <div className="darb-card rounded-2xl p-8 text-center text-sm text-[#77766C]">
            لا توجد وظائف منشورة في قاعدة البيانات حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {featuredJobs.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => onSelectJob(job.id)}
                className="text-right darb-card rounded-2xl hover:border-[#173D32] p-5 transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs text-[#77766C]">
                    <span className="font-semibold text-[#4B3428]">{job.company_name}</span>
                    {job.company_verified && <ShieldCheck className="w-3.5 h-3.5 text-[#B69A68]" />}
                  </div>
                  <h3 className="text-base font-bold text-[#252D27] mt-1">{job.title}</h3>
                  <div className="flex items-center gap-2 text-xs text-[#77766C] mt-2">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#79543B]" />
                      {job.governorate}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{job.work_type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeTimeAr(job.created_at)}</span>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#EEE8DC] w-full flex items-center justify-between">
                  <span className="text-sm font-bold text-[#173D32] font-mono-num">
                    {formatSalaryRangeIQD(job.salary_min_iqd, job.salary_max_iqd)}
                  </span>
                  <span className="text-xs font-semibold text-[#79543B]">التفاصيل والتقديم ←</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Featured Experts */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#102C25]">خبراء ومستشارو درب</h2>
            <p className="text-xs text-[#77766C] mt-0.5">احصل على توجيه عملي لتطوير مسارك المهني</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('experts')}
            className="min-h-[40px] px-3 text-sm font-semibold text-[#79543B] hover:text-[#4B3428] hover:underline whitespace-nowrap"
          >
            دليل الخبراء الكامل
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
            ))}
          </div>
        ) : featuredExperts.length === 0 ? (
          <div className="darb-card rounded-2xl p-8 text-center text-sm text-[#77766C]">
            لا يوجد خبراء مسجلون في قاعدة البيانات حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {featuredExperts.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => onNavigateTab('experts')}
                className="text-right darb-card rounded-2xl hover:border-[#173D32] p-5 transition-all space-y-3"
              >
                <div className="flex items-center gap-3">
                  {exp.avatar_url ? (
                    <img
                      src={exp.avatar_url}
                      alt={exp.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-[#E5DED1]"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center">
                      <UserCheck className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <h3 className="text-sm font-bold text-[#252D27] truncate">{exp.name}</h3>
                      {exp.verified && <ShieldCheck className="w-3.5 h-3.5 text-[#B69A68] shrink-0" />}
                    </div>
                    <p className="text-xs text-[#77766C] truncate">{exp.specialty}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EEE8DC] gap-2">
                  <div className="min-w-0">
                    <span className="font-bold text-[#687C5B]">الاستشارة: مجاناً</span>
                    <span className="text-[#D8C3A5] mx-1.5">·</span>
                    <span className="font-bold text-[#173D32] font-mono-num">
                      الكورس: {formatIQD(exp.consultation_fee_iqd)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[#B69A68] font-semibold tabular-nums shrink-0">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {exp.rating.toFixed(1)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
