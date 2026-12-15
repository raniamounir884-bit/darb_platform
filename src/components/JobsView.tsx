import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { filterJobsList } from '../lib/filters';
import {
  APPLICATION_STATUS_LABELS,
  formatRelativeTimeAr,
  formatSalaryRangeIQD,
} from '../lib/format';
import {
  fetchJobApplicationsFromSupabase,
  fetchLiveJobsFromSupabase,
  getSupabaseConfigError,
  subscribeToSupabaseTable,
} from '../lib/supabase';
import {
  IRAQI_GOVERNORATES,
  JOB_CATEGORIES,
  WORK_TYPES,
  type JobApplication,
  type JobListing,
  type UserProfile,
} from '../types';
import { JobDetailPanel } from './JobDetailModal';
import type { PartnerSummary } from '../lib/messaging';

interface JobsViewProps {
  currentUser: UserProfile | null;
  initialJobId?: string | null;
  onRequireAuth: () => void;
  onMessageEmployer: (employerId: string, partnerHint?: PartnerSummary) => void;
  onUserUpdated: (user: UserProfile) => void;
}

export function JobsView({
  currentUser,
  initialJobId,
  onRequireAuth,
  onMessageEmployer,
  onUserUpdated,
}: JobsViewProps) {
  const [subTab, setSubTab] = useState<'browse' | 'saved' | 'applications'>('browse');
  const [query, setQuery] = useState('');
  const [governorate, setGovernorate] = useState('الكل');
  const [workType, setWorkType] = useState('الكل');
  const [category, setCategory] = useState('الكل');
  const [minSalary, setMinSalary] = useState('0');
  const [showFilters, setShowFilters] = useState(false);

  const [sourceJobs, setSourceJobs] = useState<JobListing[]>([]);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [appliedIds, setAppliedIds] = useState<Set<string>>(() => new Set());

  const applyClientFilters = useCallback(
    (baseList: JobListing[], savedSet: Set<string>, appliedSet: Set<string>) =>
      filterJobsList(baseList, {
        q: query,
        governorate,
        workType,
        category,
        minSalary: Number(minSalary) || 0,
        savedOnly: subTab === 'saved',
        savedIds: savedSet,
        appliedIds: appliedSet,
      }),
    [query, governorate, workType, category, minSalary, subTab]
  );

  const syncSelectedJob = useCallback(
    (list: JobListing[]) => {
      setSelectedJob((prev) => {
        if (initialJobId) {
          const match = list.find((j) => j.id === initialJobId);
          if (match) return match;
        }
        if (prev) {
          const updated = list.find((j) => j.id === prev.id);
          if (updated) return updated;
        }
        return list[0] || null;
      });
    },
    [initialJobId]
  );

  const fetchSupabaseJobs = useCallback(async () => {
    const configErr = getSupabaseConfigError();
    if (configErr) {
      setErrorMsg(configErr);
      setSourceJobs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const liveJobs = await fetchLiveJobsFromSupabase();
      setSourceJobs(liveJobs);
    } catch (err) {
      setSourceJobs([]);
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحميل الوظائف من Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchApplications = useCallback(async () => {
    const configErr = getSupabaseConfigError();
    if (configErr) {
      setErrorMsg(configErr);
      setApplications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const apps = await fetchJobApplicationsFromSupabase(currentUser?.name || 'زائر منصة درب');
      setApplications(apps);
    } catch (err) {
      setApplications([]);
      setErrorMsg(err instanceof Error ? err.message : 'تعذر قراءة طلبات التوظيف من Supabase.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.name]);

  useEffect(() => {
    const filtered = applyClientFilters(sourceJobs, savedIds, appliedIds);
    setJobs(filtered);
    syncSelectedJob(filtered);
  }, [sourceJobs, applyClientFilters, savedIds, appliedIds, syncSelectedJob]);

  useEffect(() => {
    if (subTab === 'applications') {
      void fetchApplications();
      return;
    }
    void fetchSupabaseJobs();
    const unsubscribe = subscribeToSupabaseTable('jobs', () => {
      void fetchSupabaseJobs();
    });
    const onFocus = () => {
      void fetchSupabaseJobs();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', onFocus);
    };
  }, [subTab, fetchSupabaseJobs, fetchApplications]);

  useEffect(() => {
    if (initialJobId) {
      setMobileModalOpen(true);
    }
  }, [initialJobId]);

  async function handleToggleSave(jobId: string) {
    setSavedIds((prev) => {
      const next = new Set(prev);
      const nowSaved = !next.has(jobId);
      if (nowSaved) next.add(jobId);
      else next.delete(jobId);

      setJobs((curr) =>
        curr
          .map((j) => (j.id === jobId ? { ...j, is_saved: nowSaved } : j))
          .filter((j) => (subTab === 'saved' ? j.is_saved : true))
      );
      setSelectedJob((curr) => (curr && curr.id === jobId ? { ...curr, is_saved: nowSaved } : curr));
      return next;
    });
  }

  function handleApplied(jobId: string) {
    setAppliedIds((prev) => new Set(prev).add(jobId));
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, has_applied: true, applicants_count: (j.applicants_count || 0) + 1 } : j
      )
    );
    setSelectedJob((prev) =>
      prev && prev.id === jobId
        ? { ...prev, has_applied: true, applicants_count: (prev.applicants_count || 0) + 1 }
        : prev
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#102C25]">الوظائف والفرص في العراق</h1>
          <p className="text-sm text-[#77766C] mt-1">
            ابحث حسب المحافظة، نمط الدوام، والراتب الشهري بالدينار العراقي
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#EEE8DC] border border-[#E5DED1] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('browse')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'browse' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
            }`}
          >
            تصفح الوظائف
          </button>
          <button
            type="button"
            onClick={() => setSubTab('saved')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'saved' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
            }`}
          >
            المحفوظة
          </button>
          <button
            type="button"
            onClick={() => setSubTab('applications')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'applications' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
            }`}
          >
            طلباتي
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
            onClick={() => void (subTab === 'applications' ? fetchApplications() : fetchSupabaseJobs())}
            className="min-h-[38px] px-4 rounded-xl bg-[#79543B] hover:bg-[#4B3428] text-white text-xs font-semibold shrink-0 self-start sm:self-center transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {subTab !== 'applications' ? (
        <>
          {/* Search & Filters Bar */}
          <div className="darb-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#79543B] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن مسمى وظيفي، شركة، أو مهارة..."
                  className="w-full h-11 pr-10 pl-4 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] placeholder:text-[#77766C] focus:outline-none focus:border-[#173D32] transition-colors"
                />
              </div>

              <select
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                aria-label="تصفية حسب المحافظة"
                className="h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32] transition-colors"
              >
                <option value="الكل">كل المحافظات</option>
                {IRAQI_GOVERNORATES.map((gov) => (
                  <option key={gov} value={gov}>
                    {gov}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  showFilters || category !== 'الكل' || minSalary !== '0'
                    ? 'border-[#173D32] bg-[#173D32]/10 text-[#173D32]'
                    : 'border-[#E5DED1] bg-[#EEE8DC]/45 text-[#4B3428] hover:border-[#79543B]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>تصفية متقدمة</span>
              </button>
            </div>

            {/* Work Type Segmented Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {['الكل', ...WORK_TYPES].map((wt) => (
                <button
                  key={wt}
                  type="button"
                  onClick={() => setWorkType(wt)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    workType === wt
                      ? 'bg-[#173D32] text-white'
                      : 'bg-[#EEE8DC]/70 text-[#4B3428] hover:bg-[#EEE8DC] hover:text-[#102C25]'
                  }`}
                >
                  {wt === 'الكل' ? 'كل أنماط العمل' : wt}
                </button>
              ))}
            </div>

            {showFilters && (
              <div className="pt-3 border-t border-[#E5DED1] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#77766C] mb-1">التخصص / القطاع</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  >
                    <option value="الكل">جميع القطاعات</option>
                    {JOB_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#77766C] mb-1">الحد الأدنى للراتب (د.ع)</label>
                  <select
                    value={minSalary}
                    onChange={(e) => setMinSalary(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  >
                    <option value="0">أي راتب</option>
                    <option value="750000">750,000 د.ع فأكثر</option>
                    <option value="1250000">1,250,000 د.ع فأكثر</option>
                    <option value="2000000">2,000,000 د.ع فأكثر</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Master-Detail Split Grid */}
          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-36 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
                ))}
              </div>
              <div className="hidden lg:block lg:col-span-6 h-[520px] rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="darb-card rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center mx-auto">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#102C25]">
                {subTab === 'saved' ? 'لا توجد وظائف محفوظة بعد' : 'لا توجد وظائف مطابقة لبحثك حالياً'}
              </h3>
              <p className="text-sm text-[#77766C]">
                {subTab === 'saved'
                  ? 'احفظ الوظائف التي تهمك للعودة إليها والتقديم لاحقاً.'
                  : 'تأكد من وجود وظائف منشورة في جدول jobs داخل Supabase أو جرّب تعديل الفلاتر.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubTab('browse');
                  setQuery('');
                  setGovernorate('الكل');
                  setWorkType('الكل');
                  setCategory('الكل');
                  setMinSalary('0');
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold transition-colors"
              >
                عرض جميع الوظائف
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Jobs List */}
              <div className="lg:col-span-6 space-y-3">
                {jobs.map((job) => {
                  const isActive = selectedJob?.id === job.id;
                  return (
                    <article
                      key={job.id}
                      onClick={() => {
                        setSelectedJob(job);
                        if (window.innerWidth < 1024) {
                          setMobileModalOpen(true);
                        }
                      }}
                      className={`p-5 rounded-2xl bg-white border cursor-pointer transition-all ${
                        isActive
                          ? 'border-[#173D32] ring-1 ring-[#173D32]/20 shadow-[0_6px_20px_rgba(16,44,37,0.08)]'
                          : 'border-[#E5DED1] shadow-[0_2px_10px_rgba(16,44,37,0.03)] hover:border-[#B69A68]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-semibold text-[#4B3428] truncate">{job.company_name}</span>
                            {job.company_verified && (
                              <ShieldCheck className="w-3.5 h-3.5 text-[#B69A68] shrink-0" />
                            )}
                          </div>
                          <h3 className="text-base font-bold text-[#102C25] mt-1 leading-snug">{job.title}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleToggleSave(job.id);
                          }}
                          className={`min-h-[44px] min-w-[44px] -mt-1 -ml-1 flex items-center justify-center rounded-xl transition-colors ${
                            job.is_saved
                              ? 'text-[#79543B] bg-[#EEE8DC]'
                              : 'text-[#77766C] hover:bg-[#EEE8DC]/60 hover:text-[#4B3428]'
                          }`}
                          aria-label={job.is_saved ? 'إزالة من المحفوظات' : 'حفظ الوظيفة'}
                        >
                          <Bookmark className={`w-4 h-4 ${job.is_saved ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#77766C] mt-2.5">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#79543B]" />
                          {job.governorate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{job.work_type}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTimeAr(job.created_at)}</span>
                      </div>

                      <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-[#EEE8DC]">
                        <span className="text-sm font-bold text-[#173D32] font-mono-num">
                          {formatSalaryRangeIQD(job.salary_min_iqd, job.salary_max_iqd)}
                        </span>
                        {job.has_applied ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D32]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#687C5B]" />
                            تم التقديم
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-[#77766C] tabular-nums">
                            {job.applicants_count || 0} متقدم
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Sticky Job Details */}
              <div className="hidden lg:block lg:col-span-6 sticky top-20 rounded-2xl border border-[#E5DED1] shadow-[0_6px_24px_rgba(16,44,37,0.06)] overflow-hidden max-h-[calc(100vh-6.5rem)]">
                {selectedJob && (
                  <JobDetailPanel
                    job={selectedJob}
                    currentUser={currentUser}
                    onRequireAuth={onRequireAuth}
                    onToggleSave={handleToggleSave}
                    onApplied={handleApplied}
                    onMessageEmployer={onMessageEmployer}
                    onUserUpdated={onUserUpdated}
                  />
                )}
              </div>
            </div>
          )}

          {/* Mobile Bottom Sheet / Modal Detail */}
          {mobileModalOpen && selectedJob && (
            <div className="lg:hidden">
              <JobDetailPanel
                job={selectedJob}
                currentUser={currentUser}
                isModal
                onClose={() => setMobileModalOpen(false)}
                onRequireAuth={onRequireAuth}
                onToggleSave={handleToggleSave}
                onApplied={handleApplied}
                onMessageEmployer={onMessageEmployer}
                onUserUpdated={onUserUpdated}
              />
            </div>
          )}
        </>
      ) : (
        /* My Applications Tab */
        <div className="space-y-3">
          {loading ? (
            <div className="h-40 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
          ) : applications.length === 0 ? (
            <div className="darb-card rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center mx-auto">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-[#102C25]">لم تتقدم على أي وظيفة بعد</h3>
              <p className="text-sm text-[#77766C]">تصفح الفرص المتاحة وقدّم بسيرتك الذاتية خلال ثوانٍ.</p>
              <button
                type="button"
                onClick={() => setSubTab('browse')}
                className="min-h-[44px] px-5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold transition-colors"
              >
                استعراض الوظائف
              </button>
            </div>
          ) : (
            applications.map((app) => {
              const statusMeta = APPLICATION_STATUS_LABELS[app.status] || APPLICATION_STATUS_LABELS.pending;
              return (
                <div
                  key={app.id}
                  className="darb-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#77766C]">
                      <span className="font-semibold text-[#4B3428]">{app.company_name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{app.governorate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTimeAr(app.created_at)}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#102C25] mt-1">{app.job_title}</h3>
                    {app.salary_min_iqd ? (
                      <p className="text-xs font-bold text-[#173D32] font-mono-num mt-1">
                        {formatSalaryRangeIQD(app.salary_min_iqd, app.salary_max_iqd || app.salary_min_iqd)}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${statusMeta.tone}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
