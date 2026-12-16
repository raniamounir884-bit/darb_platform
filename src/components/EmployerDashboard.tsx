import { useCallback, useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, MessageSquare, Plus, Users, XCircle } from 'lucide-react';
import {
  APPLICATION_STATUS_LABELS,
  formatRelativeTimeAr,
  formatSalaryRangeIQD,
} from '../lib/format';
import {
  createMockJob,
  getMockJobApplications,
  getMockJobs,
  updateMockApplicationStatus,
  updateMockJobStatus,
} from '../lib/demoData';
import {
  SUPABASE_AUTO_CONNECT_ENABLED,
  createJobInSupabase,
  fetchJobApplicationsFromSupabase,
  fetchLiveJobsFromSupabase,
  getSupabaseConfigError,
  updateBookingStatusInSupabase,
  updateJobStatusInSupabase,
} from '../lib/supabase';
import {
  IRAQI_GOVERNORATES,
  JOB_CATEGORIES,
  WORK_TYPES,
  type ApplicationStatus,
  type JobApplication,
  type JobListing,
  type UserProfile,
  type WorkType,
} from '../types';
import type { PartnerSummary } from '../lib/messaging';

interface EmployerDashboardProps {
  currentUser: UserProfile;
  onMessageApplicant: (applicantId: string, partnerHint?: PartnerSummary) => void;
}

export function EmployerDashboard({ currentUser, onMessageApplicant }: EmployerDashboardProps) {
  const [tab, setTab] = useState<'jobs' | 'applicants' | 'new'>('jobs');
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState(currentUser.company_name || currentUser.name);
  const [governorate, setGovernorate] = useState(currentUser.governorate || 'بغداد');
  const [workType, setWorkType] = useState<WorkType>('دوام كامل');
  const [category, setCategory] = useState<string>(currentUser.company_sector || JOB_CATEGORIES[0]);
  const [salaryMin, setSalaryMin] = useState('1000000');
  const [salaryMax, setSalaryMax] = useState('1600000');
  const [description, setDescription] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    const targetCompany = (currentUser.company_name || currentUser.name).trim().toLowerCase();

    if (!SUPABASE_AUTO_CONNECT_ENABLED) {
      const allJobs = getMockJobs(true);
      const allApps = getMockJobApplications();
      const myJobs = allJobs.filter(
        (j) =>
          j.employer_id === currentUser.id ||
          j.company_name.trim().toLowerCase() === targetCompany
      );
      const myApps = allApps.filter(
        (a) =>
          !a.company_name ||
          a.company_name.trim().toLowerCase() === targetCompany ||
          myJobs.some((j) => j.title === a.job_title)
      );
      setJobs(myJobs);
      setApplications(myApps);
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
      const [allJobs, allApps] = await Promise.all([
        fetchLiveJobsFromSupabase(true),
        fetchJobApplicationsFromSupabase(),
      ]);
      const myJobs = allJobs.filter(
        (j) =>
          j.employer_id === currentUser.id ||
          j.company_name.trim().toLowerCase() === targetCompany
      );
      const myApps = allApps.filter(
        (a) =>
          !a.company_name ||
          a.company_name.trim().toLowerCase() === targetCompany ||
          myJobs.some((j) => j.title === a.job_title)
      );
      setJobs(myJobs);
      setApplications(myApps);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحميل بيانات الشركة.',
      });
    } finally {
      setLoading(false);
    }
  }, [currentUser.id, currentUser.company_name, currentUser.name]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const requirements = requirementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const benefits = benefitsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const jobPayload = {
        employer_id: currentUser.id,
        title,
        company_name: companyName,
        company_verified: Boolean(currentUser.verified),
        governorate,
        work_type: workType,
        category,
        salary_min_iqd: Number(salaryMin) || 800000,
        salary_max_iqd: Number(salaryMax) || 1200000,
        description,
        requirements,
        benefits,
        status: (currentUser.verified ? 'active' : 'pending') as 'active' | 'pending',
      };

      const created = SUPABASE_AUTO_CONNECT_ENABLED
        ? await createJobInSupabase(jobPayload)
        : createMockJob(jobPayload);
      setJobs((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setRequirementsText('');
      setBenefitsText('');
      setTab('jobs');
      setFeedback({
        type: 'ok',
        text: 'تم نشر الإعلان الوظيفي بنجاح.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر نشر الوظيفة.',
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleJobStatus(job: JobListing) {
    const nextStatus = job.status === 'closed' ? 'active' : 'closed';
    if (!SUPABASE_AUTO_CONNECT_ENABLED) {
      updateMockJobStatus(job.id, nextStatus);
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j)));
      return;
    }
    try {
      const updated = await updateJobStatusInSupabase(job.id, nextStatus);
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, status: updated.status } : j)));
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحديث حالة الوظيفة.',
      });
    }
  }

  async function handleApplicationStatus(appId: string, status: ApplicationStatus) {
    if (!SUPABASE_AUTO_CONNECT_ENABLED) {
      updateMockApplicationStatus(appId, status);
      setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      setFeedback({ type: 'ok', text: 'تم تحديث حالة الطلب بنجاح.' });
      return;
    }
    try {
      await updateBookingStatusInSupabase(appId, status);
      setApplications((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      setFeedback({ type: 'ok', text: 'تم تحديث حالة الطلب بنجاح.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحديث حالة الطلب.',
      });
    }
  }

  const activeJobsCount = jobs.filter((j) => j.status === 'active').length;
  const shortlistedCount = applications.filter((a) => a.status === 'shortlisted' || a.status === 'accepted').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#102C25]">لوحة صاحب العمل</h1>
          <p className="text-sm text-[#77766C] mt-1">
            {currentUser.company_name || currentUser.name} · إدارة الوظائف واستقطاب الكفاءات
          </p>
        </div>

        <button
          type="button"
          onClick={() => setTab('new')}
          className="min-h-[44px] px-4 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 self-start transition-colors"
        >
          <Plus className="w-4 h-4 text-[#B69A68]" />
          <span>نشر وظيفة جديدة</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'إجمالي الوظائف', value: jobs.length, accent: 'text-[#102C25]' },
          { label: 'الوظائف النشطة', value: activeJobsCount, accent: 'text-[#173D32]' },
          { label: 'إجمالي المتقدمين', value: applications.length, accent: 'text-[#79543B]' },
          { label: 'المرشحون والمقبولون', value: shortlistedCount, accent: 'text-[#173D32]' },
        ].map((kpi) => (
          <div key={kpi.label} className="darb-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-[#77766C]">{kpi.label}</p>
            <p className={`text-2xl font-bold tabular-nums mt-1 ${kpi.accent}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#EEE8DC] border border-[#E5DED1] rounded-xl overflow-x-auto max-w-full">
        <button
          type="button"
          onClick={() => setTab('jobs')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'jobs' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
          }`}
        >
          الوظائف المنشورة ({jobs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('applicants')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'applicants' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
          }`}
        >
          المتقدمون ({applications.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('new')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'new' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
          }`}
        >
          إعلان وظيفي جديد
        </button>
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

      {tab === 'jobs' && (
        <div className="space-y-3">
          {loading ? (
            <div className="h-36 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
          ) : jobs.length === 0 ? (
            <div className="darb-card rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center mx-auto">
                <Briefcase className="w-6 h-6" />
              </div>
              <p className="text-base font-bold text-[#102C25]">لم تنشر أي وظيفة بعد</p>
              <button
                type="button"
                onClick={() => setTab('new')}
                className="min-h-[44px] px-5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold transition-colors"
              >
                انشر وظيفتك الأولى
              </button>
            </div>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className="darb-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#77766C]">
                    <span>{job.governorate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.work_type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeTimeAr(job.created_at)}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#102C25]">{job.title}</h3>
                  <p className="text-xs font-bold text-[#173D32] font-mono-num">
                    {formatSalaryRangeIQD(job.salary_min_iqd, job.salary_max_iqd)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-semibold text-[#4B3428] tabular-nums">
                    {job.applicants_count || 0} متقدم
                  </span>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                      job.status === 'active'
                        ? 'bg-[#173D32]/12 text-[#173D32]'
                        : job.status === 'pending'
                          ? 'bg-[#EEE8DC] text-[#4B3428]'
                          : 'bg-[#77766C]/15 text-[#77766C]'
                    }`}
                  >
                    {job.status === 'active' ? 'نشطة' : job.status === 'pending' ? 'بانتظار الموافقة' : 'مغلقة'}
                  </span>
                  {job.status !== 'pending' && (
                    <button
                      type="button"
                      onClick={() => void handleToggleJobStatus(job)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#E5DED1] bg-white hover:border-[#79543B] text-xs font-semibold text-[#4B3428] transition-colors"
                    >
                      {job.status === 'closed' ? 'إعادة فتح' : 'إغلاق الوظيفة'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'applicants' && (
        <div className="space-y-3">
          {applications.length === 0 ? (
            <div className="darb-card rounded-2xl p-10 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-base font-bold text-[#102C25]">لا توجد طلبات توظيف واردة بعد</p>
              <p className="text-sm text-[#77766C]">ستظهر هنا بيانات المتقدمين فور التقديم.</p>
            </div>
          ) : (
            applications.map((app) => {
              const statusMeta = APPLICATION_STATUS_LABELS[app.status] || APPLICATION_STATUS_LABELS.pending;
              return (
                <div key={app.id} className="darb-card rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#77766C]">
                        التقديم على: <strong className="text-[#4B3428]">{app.job_title}</strong> ·{' '}
                        {formatRelativeTimeAr(app.created_at)}
                      </p>
                      <h3 className="text-base font-bold text-[#102C25] mt-1">{app.applicant_name}</h3>
                    </div>
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold self-start ${statusMeta.tone}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  {app.cover_note && (
                    <p className="text-sm text-[#252D27] bg-[#EEE8DC]/60 p-3.5 rounded-xl border border-[#E5DED1]">
                      {app.cover_note}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EEE8DC]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onMessageApplicant(app.applicant_id, {
                            id: app.applicant_id,
                            name: app.applicant_name || 'متقدم للوظيفة',
                            role: 'job_seeker',
                            title: app.applicant_title || app.job_title || 'باحث عن عمل',
                            avatar_url: '',
                            verified: false,
                            governorate: app.applicant_governorate || 'العراق',
                          })
                        }
                        className="min-h-[40px] px-3.5 rounded-xl border border-[#79543B] bg-[#EEE8DC]/60 hover:bg-[#79543B] hover:text-white text-xs font-semibold text-[#4B3428] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>مراسلة</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleApplicationStatus(app.id, 'shortlisted')}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#EEE8DC] hover:bg-[#D8C3A5]/60 text-xs font-semibold text-[#4B3428] transition-colors"
                      >
                        ترشيح للمقابلة
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleApplicationStatus(app.id, 'accepted')}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>قبول</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleApplicationStatus(app.id, 'rejected')}
                        className="min-h-[40px] px-3.5 rounded-xl border border-[#79543B]/35 hover:bg-[#79543B]/10 text-xs font-semibold text-[#4B3428] inline-flex items-center gap-1 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5 text-[#79543B]" />
                        <span>رفض</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'new' && (
        <form onSubmit={handleCreateJob} className="darb-card rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#102C25]">نشر إعلان وظيفي جديد</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">المسمى الوظيفي</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: مهندس شبكات وأمن سيبراني"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">اسم الشركة</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">المحافظة</label>
              <select
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
              >
                {IRAQI_GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">نمط العمل</label>
              <select
                value={workType}
                onChange={(e) => setWorkType(e.target.value as WorkType)}
                className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
              >
                {WORK_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">القطاع</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
              >
                {JOB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">الحد الأدنى للراتب (د.ع)</label>
              <input
                type="number"
                required
                min={0}
                step={50000}
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] font-mono-num focus:outline-none focus:border-[#173D32]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">الحد الأعلى للراتب (د.ع)</label>
              <input
                type="number"
                required
                min={0}
                step={50000}
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] font-mono-num focus:outline-none focus:border-[#173D32]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B3428] mb-1">الوصف الوظيفي</label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اشرح طبيعة الدور والمسؤوليات اليومية..."
              className="w-full p-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">المتطلبات (كل متطلب في سطر)</label>
              <textarea
                rows={3}
                value={requirementsText}
                onChange={(e) => setRequirementsText(e.target.value)}
                placeholder={'شهادة جامعية في التخصص\nخبرة عملية سنتين فأكثر'}
                className="w-full p-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1">المزايا (كل ميزة في سطر)</label>
              <textarea
                rows={3}
                value={benefitsText}
                onChange={(e) => setBenefitsText(e.target.value)}
                placeholder={'تأمين صحي شامل\nمكافآت أداء سنوية'}
                className="w-full p-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="min-h-[48px] px-8 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {creating ? 'جاري النشر...' : 'نشر الإعلان الوظيفي'}
          </button>
        </form>
      )}
    </div>
  );
}
