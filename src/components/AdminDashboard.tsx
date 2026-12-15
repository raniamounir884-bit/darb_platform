import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck, Trash2, Users, XCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatRelativeTimeAr, formatSalaryRangeIQD, ROLE_LABELS } from '../lib/format';
import type { AdminOverview } from '../types';

export function AdminDashboard() {
  const [tab, setTab] = useState<'verifications' | 'jobs' | 'users'>('verifications');
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleVerification(userId: string, decision: 'approved' | 'rejected') {
    await apiFetch(`/api/admin/verifications/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    });
    setFeedback(decision === 'approved' ? 'تم توثيق الحساب بنجاح.' : 'تم رفض طلب التوثيق وإخطار المستخدم.');
    await loadOverview();
  }

  async function handleToggleSuspend(userId: string, suspend: boolean) {
    await apiFetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_suspended: suspend }),
    });
    setFeedback(suspend ? 'تم تعليق الحساب.' : 'تم إعادة تفعيل الحساب.');
    await loadOverview();
  }

  async function handleJobStatus(jobId: string, status: 'active' | 'closed') {
    await apiFetch(`/api/admin/jobs/${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setFeedback(status === 'active' ? 'تمت الموافقة على نشر الوظيفة.' : 'تم إغلاق الوظيفة.');
    await loadOverview();
  }

  async function handleDeleteJob(jobId: string) {
    await apiFetch(`/api/admin/jobs/${jobId}`, { method: 'DELETE' });
    setFeedback('تم حذف الإعلان الوظيفي.');
    await loadOverview();
  }

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
        <div className="h-64 rounded-2xl bg-[#EEE8DC]/60 border border-[#E5DED1] animate-pulse" />
      </div>
    );
  }

  const filteredUsers =
    roleFilter === 'all' ? data.users : data.users.filter((u) => u.role === roleFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#102C25]">لوحة إدارة منصة درب</h1>
        <p className="text-sm text-[#77766C] mt-1">إدارة المستخدمين، مراجعة الوظائف، والبت في طلبات التوثيق</p>
      </div>

      {/* Platform KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'إجمالي المستخدمين', value: data.stats.total_users, accent: 'text-[#102C25]' },
          { label: 'الوظائف النشطة', value: data.stats.active_jobs, accent: 'text-[#173D32]' },
          { label: 'طلبات التوثيق المعلقة', value: data.stats.pending_verifications, accent: 'text-[#79543B]' },
          { label: 'الطلبات والاستشارات', value: data.stats.applications + data.stats.consultations, accent: 'text-[#173D32]' },
        ].map((kpi) => (
          <div key={kpi.label} className="darb-card rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-[#77766C]">{kpi.label}</p>
            <p className={`text-2xl font-bold tabular-nums mt-1 ${kpi.accent}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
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
          onClick={() => setTab('jobs')}
          className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'jobs' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#4B3428] hover:text-[#102C25]'
          }`}
        >
          الوظائف ({data.jobs.length})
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
        <div className="p-3.5 rounded-xl bg-[#173D32]/10 border border-[#173D32]/25 text-[#173D32] text-sm">
          {feedback}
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
                    onClick={() => handleVerification(u.id, 'approved')}
                    className="min-h-[42px] px-4 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#B69A68]" />
                    <span>اعتماد التوثيق</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerification(u.id, 'rejected')}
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

      {tab === 'jobs' && (
        <div className="darb-card rounded-2xl divide-y divide-[#EEE8DC] overflow-hidden">
          {data.jobs.map((job) => (
            <div key={job.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#77766C]">
                  <span className="font-semibold text-[#4B3428]">{job.company_name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{job.governorate}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTimeAr(job.created_at)}</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[#102C25] mt-1">{job.title}</h3>
                <p className="text-xs font-bold text-[#173D32] font-mono-num mt-0.5">
                  {formatSalaryRangeIQD(job.salary_min_iqd, job.salary_max_iqd)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    job.status === 'active'
                      ? 'bg-[#173D32]/12 text-[#173D32]'
                      : job.status === 'pending'
                        ? 'bg-[#EEE8DC] text-[#4B3428]'
                        : 'bg-[#77766C]/15 text-[#77766C]'
                  }`}
                >
                  {job.status === 'active' ? 'منشورة' : job.status === 'pending' ? 'بانتظار الموافقة' : 'مغلقة'}
                </span>

                {job.status !== 'active' && (
                  <button
                    type="button"
                    onClick={() => handleJobStatus(job.id, 'active')}
                    className="min-h-[38px] px-3 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-xs font-semibold transition-colors"
                  >
                    نشر
                  </button>
                )}

                {job.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => handleJobStatus(job.id, 'closed')}
                    className="min-h-[38px] px-3 rounded-xl border border-[#E5DED1] bg-white hover:border-[#79543B] text-xs font-semibold text-[#4B3428] transition-colors"
                  >
                    إغلاق
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDeleteJob(job.id)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#79543B]/35 text-[#79543B] hover:bg-[#79543B]/10 transition-colors"
                  aria-label="حذف الوظيفة"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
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
                    onClick={() => handleToggleSuspend(u.id, !u.is_suspended)}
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
