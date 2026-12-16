import { useState } from 'react';
import { Bookmark, CheckCircle2, FileText, MapPin, MessageSquare, Send, ShieldCheck, Upload, X } from 'lucide-react';
import { createMockJobApplication, upsertMockUser } from '../lib/demoData';
import { formatRelativeTimeAr, formatSalaryRangeIQD } from '../lib/format';
import type { PartnerSummary } from '../lib/messaging';
import {
  createBookingInSupabase,
  SUPABASE_AUTO_CONNECT_ENABLED,
  upsertProfileInSupabase,
} from '../lib/supabase';
import type { JobListing, UserProfile } from '../types';

interface JobDetailPanelProps {
  job: JobListing;
  currentUser: UserProfile | null;
  isModal?: boolean;
  onClose?: () => void;
  onRequireAuth: () => void;
  onToggleSave: (jobId: string) => Promise<void>;
  onApplied: (jobId: string) => void;
  onMessageEmployer: (employerId: string, partnerHint?: PartnerSummary) => void;
  onUserUpdated: (user: UserProfile) => void;
}

export function JobDetailPanel({
  job,
  currentUser,
  isModal = false,
  onClose,
  onToggleSave,
  onApplied,
  onMessageEmployer,
  onUserUpdated,
}: JobDetailPanelProps) {
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [uploadingCv, setUploadingCv] = useState(false);
  const [attachedFileId, setAttachedFileId] = useState(currentUser?.cv_file_id || '');
  const [attachedFilename, setAttachedFilename] = useState(currentUser?.cv_filename || '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleCvFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'الحد الأقصى لحجم السيرة الذاتية هو 5 ميجابايت.' });
      return;
    }
    setUploadingCv(true);
    setFeedback(null);
    try {
      const fileId = `cv_${Date.now()}`;
      setAttachedFileId(fileId);
      setAttachedFilename(file.name);
      if (currentUser) {
        const updated = SUPABASE_AUTO_CONNECT_ENABLED
          ? await upsertProfileInSupabase({
              id: currentUser.id,
              full_name: currentUser.name,
              email: currentUser.email,
              role: currentUser.role,
              specialty: currentUser.specialty,
              cv_file_id: fileId,
              cv_filename: file.name,
            })
          : upsertMockUser({
              id: currentUser.id,
              full_name: currentUser.name,
              email: currentUser.email,
              role: currentUser.role,
              specialty: currentUser.specialty,
              cv_file_id: fileId,
              cv_filename: file.name,
            });
        onUserUpdated({ ...currentUser, ...updated, cv_file_id: fileId, cv_filename: file.name });
      }
      setFeedback({ type: 'ok', text: `تم إرفاق السيرة الذاتية: ${file.name}` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'فشل حفظ بيانات السيرة الذاتية.' });
    } finally {
      setUploadingCv(false);
    }
  }

  async function handleSubmitApplication(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      if (SUPABASE_AUTO_CONNECT_ENABLED) {
        await createBookingInSupabase({
          user_name: currentUser?.name || 'زائر منصة درب',
          target_title: job.title,
          booking_type: 'job_application',
          status: 'pending',
          expert_id: job.id,
          expert_name: job.company_name,
          seeker_id: currentUser?.id,
          notes: coverNote || `سيرة ذاتية: ${attachedFilename || currentUser?.cv_filename || 'ملف درب'}`,
        });
      } else {
        createMockJobApplication({
          job,
          applicant_id: currentUser?.id || 'guest_visitor',
          applicant_name: currentUser?.name || 'زائر منصة درب',
          applicant_title: currentUser?.title || 'باحث عن عمل',
          applicant_email: currentUser?.email || '',
          applicant_governorate: currentUser?.governorate || 'بغداد',
          cover_note: coverNote,
          cv_file_id: attachedFileId || currentUser?.cv_file_id || '',
          cv_filename: attachedFilename || currentUser?.cv_filename || 'السيرة الذاتية',
        });
      }
      onApplied(job.id);
      setShowApplyForm(false);
      setCoverNote('');
      setFeedback({ type: 'ok', text: 'تم إرسال طلب التوظيف بنجاح.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر إرسال طلب التوظيف.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  const content = (
    <div className="flex flex-col h-full bg-white">
      <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-[#285746] bg-[#102C25] text-white">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#D8C3A5]">
            <span className="font-semibold text-white">{job.company_name}</span>
            {job.company_verified && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#B69A68] font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  جهة موثقة
                </span>
              </>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1.5 leading-snug">{job.title}</h2>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#D8C3A5] mt-2">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#B69A68]" />
              {job.governorate}
            </span>
            <span aria-hidden="true">·</span>
            <span>{job.work_type}</span>
            <span aria-hidden="true">·</span>
            <span>{job.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatRelativeTimeAr(job.created_at)}</span>
          </div>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#D8C3A5] hover:bg-[#173D32] hover:text-white transition-colors"
            aria-label="إغلاق تفاصيل الوظيفة"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
        {/* Compensation Strip */}
        <div className="p-4 rounded-xl bg-[#EEE8DC] border border-[#E5DED1] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#77766C]">الراتب الشهري التقديري</p>
            <p className="text-lg font-bold text-[#173D32] font-mono-num mt-0.5">
              {formatSalaryRangeIQD(job.salary_min_iqd, job.salary_max_iqd)}
            </p>
          </div>
          <div className="text-left">
            <p className="text-xs text-[#77766C]">المتقدمون</p>
            <p className="text-sm font-semibold text-[#102C25] tabular-nums mt-0.5">
              {job.applicants_count || 0} متقدم
            </p>
          </div>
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

        <div>
          <h3 className="text-sm font-bold text-[#102C25] mb-2">الوصف الوظيفي</h3>
          <p className="text-sm text-[#252D27] leading-relaxed whitespace-pre-line">{job.description}</p>
        </div>

        {job.requirements.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-[#102C25] mb-2.5">المتطلبات والمهارات</h3>
            <ul className="space-y-2">
              {job.requirements.map((req, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#252D27]">
                  <CheckCircle2 className="w-4 h-4 text-[#173D32] shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {job.benefits.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-[#102C25] mb-2.5">المزايا وبيئة العمل</h3>
            <ul className="space-y-2">
              {job.benefits.map((ben, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#252D27]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#79543B] shrink-0 mt-2" />
                  <span>{ben}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {showApplyForm && (
          <form onSubmit={handleSubmitApplication} className="p-4 rounded-2xl bg-[#EEE8DC]/70 border border-[#E5DED1] space-y-4">
            <h4 className="text-sm font-bold text-[#102C25]">إرسال طلب التوظيف</h4>
            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1.5">رسالة تعريفية لصاحب العمل</label>
              <textarea
                rows={3}
                required
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="اكتب نبذة مختصرة عن خبرتك ولماذا تناسب هذه الوظيفة..."
                className="w-full p-3 rounded-xl border border-[#E5DED1] bg-white text-sm text-[#252D27] placeholder:text-[#77766C] focus:outline-none focus:border-[#173D32]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B3428] mb-1.5">السيرة الذاتية المرفقة</label>
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#E5DED1]">
                <div className="flex items-center gap-2 text-xs text-[#252D27] min-w-0">
                  <FileText className="w-4 h-4 text-[#79543B] shrink-0" />
                  <span className="truncate">
                    {attachedFilename || currentUser?.cv_filename || 'سيتم إرفاق بيانات ملفك الشخصي في درب'}
                  </span>
                </div>
                <label className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#EEE8DC] hover:bg-[#D8C3A5]/50 text-xs font-semibold text-[#4B3428] cursor-pointer inline-flex items-center gap-1.5 shrink-0 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingCv ? 'جاري الحفظ...' : 'اختيار ملف'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt,.png,.jpg"
                    onChange={handleCvFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
              {attachedFileId && (
                <p className="text-[11px] text-[#173D32] mt-1">معرف الملف المرفق: {attachedFileId}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={submitting || uploadingCv}
                className="flex-1 h-11 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'جاري الإرسال...' : 'تأكيد وإرسال الطلب'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowApplyForm(false)}
                className="h-11 px-4 rounded-xl border border-[#E5DED1] bg-white text-sm font-medium text-[#4B3428] hover:bg-[#EEE8DC]/50 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="p-4 sm:p-5 border-t border-[#E5DED1] bg-[#F7F4ED]/60 flex items-center gap-2.5">
        {job.has_applied ? (
          <div className="flex-1 h-12 rounded-xl bg-[#173D32]/10 border border-[#173D32]/25 text-[#173D32] text-sm font-semibold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>تم التقديم على هذه الوظيفة</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowApplyForm(true)}
            className="flex-1 h-12 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <span>تقديم الآن</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void onToggleSave(job.id)}
          className={`min-h-[48px] min-w-[48px] px-3.5 rounded-xl border flex items-center justify-center gap-1.5 text-sm font-medium transition-colors ${
            job.is_saved
              ? 'border-[#79543B] bg-[#EEE8DC] text-[#79543B]'
              : 'border-[#E5DED1] bg-white text-[#4B3428] hover:border-[#79543B]'
          }`}
          aria-label={job.is_saved ? 'إزالة من المحفوظات' : 'حفظ الوظيفة'}
        >
          <Bookmark className={`w-4 h-4 ${job.is_saved ? 'fill-current' : ''}`} />
          <span className="hidden sm:inline">{job.is_saved ? 'محفوظة' : 'حفظ'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (isModal && onClose) {
              onClose();
            }
            onMessageEmployer(job.employer_id, {
              id: job.employer_id,
              name: job.company_name,
              role: 'employer',
              title: `صاحب عمل · ${job.title}`,
              avatar_url: '',
              verified: Boolean(job.company_verified),
              governorate: job.governorate,
            });
          }}
          className="min-h-[48px] min-w-[48px] px-3.5 rounded-xl border border-[#79543B] bg-[#79543B] hover:bg-[#4B3428] text-white flex items-center justify-center gap-1.5 text-sm font-medium transition-colors"
          aria-label="مراسلة صاحب العمل"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="hidden sm:inline">مراسلة</span>
        </button>
      </div>
    </div>
  );

  if (!isModal) return content;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#102C25]/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl border border-[#E5DED1] shadow-2xl h-[90vh] sm:h-auto sm:max-h-[88vh] overflow-hidden flex flex-col">
        <div className="w-10 h-1.5 bg-[#D8C3A5] rounded-full mx-auto mt-3 sm:hidden shrink-0" />
        {content}
      </div>
    </div>
  );
}
