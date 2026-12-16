import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileText,
  GraduationCap,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { upsertMockUser } from '../lib/demoData';
import { ROLE_LABELS } from '../lib/format';
import { SUPABASE_AUTO_CONNECT_ENABLED, upsertProfileInSupabase } from '../lib/supabase';
import {
  IRAQI_GOVERNORATES,
  JOB_CATEGORIES,
  type EducationItem,
  type ExperienceItem,
  type UserProfile,
} from '../types';

interface ProfileViewProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
}

export function ProfileView({ user, onUserUpdated }: ProfileViewProps) {
  const [name, setName] = useState(user.name);
  const [governorate, setGovernorate] = useState(user.governorate);
  const [phone, setPhone] = useState(user.phone);
  const [title, setTitle] = useState(user.title);
  const [bio, setBio] = useState(user.bio);
  const [skills, setSkills] = useState<string[]>(user.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [experience, setExperience] = useState<ExperienceItem[]>(user.experience || []);
  const [education, setEducation] = useState<EducationItem[]>(user.education || []);

  const [companyName, setCompanyName] = useState(user.company_name || '');
  const [companySector, setCompanySector] = useState(user.company_sector || JOB_CATEGORIES[0]);
  const [specialty, setSpecialty] = useState(user.specialty || JOB_CATEGORIES[0]);
  const [consultationFee, setConsultationFee] = useState(String(user.consultation_fee_iqd || 40000));
  const [yearsExp, setYearsExp] = useState(String(user.years_experience || 0));

  const [verificationNote, setVerificationNote] = useState(user.verification_note || '');
  const [saving, setSaving] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setName(user.name);
    setGovernorate(user.governorate);
    setPhone(user.phone);
    setTitle(user.title);
    setBio(user.bio);
    setSkills(user.skills || []);
    setExperience(user.experience || []);
    setEducation(user.education || []);
    setCompanyName(user.company_name || '');
    setCompanySector(user.company_sector || JOB_CATEGORIES[0]);
    setSpecialty(user.specialty || JOB_CATEGORIES[0]);
    setConsultationFee(String(user.consultation_fee_iqd || 40000));
    setYearsExp(String(user.years_experience || 0));
    setVerificationNote(user.verification_note || '');
  }, [user]);

  const [expRole, setExpRole] = useState('');
  const [expCompany, setExpCompany] = useState('');
  const [expPeriod, setExpPeriod] = useState('');
  const [expSummary, setExpSummary] = useState('');

  const [eduDegree, setEduDegree] = useState('');
  const [eduInst, setEduInst] = useState('');
  const [eduYear, setEduYear] = useState('');

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const payload = {
        id: user.id,
        full_name: name,
        email: user.email,
        role: user.role,
        specialty,
        governorate,
        phone,
        title,
        bio,
        skills,
        company_name: companyName,
        company_sector: companySector,
        consultation_fee_iqd: Number(consultationFee) || 0,
        years_experience: Number(yearsExp) || 0,
      };
      const updated = SUPABASE_AUTO_CONNECT_ENABLED
        ? await upsertProfileInSupabase(payload)
        : upsertMockUser(payload);
      onUserUpdated({
        ...updated,
        experience,
        education,
      });
      setStatusMsg({ type: 'ok', text: 'تم حفظ تحديثات الملف الشخصي بنجاح.' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر حفظ التعديلات.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadCv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setStatusMsg({ type: 'err', text: 'حجم الملف يجب أن لا يتجاوز 5 ميجابايت.' });
      return;
    }
    setUploadingCv(true);
    setStatusMsg(null);
    try {
      const fileId = `cv_${Date.now()}`;
      const payload = {
        id: user.id,
        full_name: name,
        email: user.email,
        role: user.role,
        specialty,
        cv_file_id: fileId,
        cv_filename: file.name,
      };
      const updated = SUPABASE_AUTO_CONNECT_ENABLED
        ? await upsertProfileInSupabase(payload)
        : upsertMockUser(payload);
      onUserUpdated({
        ...user,
        ...updated,
        cv_filename: file.name,
        cv_file_id: updated.cv_file_id || fileId,
      });
      setStatusMsg({ type: 'ok', text: `تم حفظ السيرة الذاتية (${file.name}) بنجاح.` });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر حفظ السيرة الذاتية.',
      });
    } finally {
      setUploadingCv(false);
    }
  }

  async function handleSubmitVerification(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    try {
      const payload = {
        id: user.id,
        full_name: name,
        email: user.email,
        role: user.role,
        specialty,
        verification_status: 'pending' as const,
        verification_note: verificationNote,
      };
      const updated = SUPABASE_AUTO_CONNECT_ENABLED
        ? await upsertProfileInSupabase(payload)
        : upsertMockUser(payload);
      onUserUpdated({
        ...user,
        ...updated,
        verification_status: 'pending',
        verification_note: verificationNote,
      });
      setStatusMsg({ type: 'ok', text: 'تم إرسال طلب التوثيق للمراجعة بنجاح.' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر إرسال طلب التوثيق.',
      });
    }
  }

  function addSkill() {
    const clean = newSkill.trim();
    if (!clean || skills.includes(clean)) return;
    setSkills((prev) => [...prev, clean]);
    setNewSkill('');
  }

  function addExperience() {
    if (!expRole.trim() || !expCompany.trim()) return;
    setExperience((prev) => [
      {
        id: `exp_${Date.now()}`,
        role: expRole.trim(),
        company: expCompany.trim(),
        period: expPeriod.trim() || '2024 - الحالي',
        summary: expSummary.trim(),
      },
      ...prev,
    ]);
    setExpRole('');
    setExpCompany('');
    setExpPeriod('');
    setExpSummary('');
  }

  function addEducation() {
    if (!eduDegree.trim() || !eduInst.trim()) return;
    setEducation((prev) => [
      {
        id: `edu_${Date.now()}`,
        degree: eduDegree.trim(),
        institution: eduInst.trim(),
        year: eduYear.trim() || '2022',
      },
      ...prev,
    ]);
    setEduDegree('');
    setEduInst('');
    setEduYear('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#102C25]">الملف الشخصي والسيرة الذاتية</h1>
          <p className="text-sm text-[#77766C] mt-1">
            {ROLE_LABELS[user.role]} · {user.governorate} · {user.email}
          </p>
        </div>
        {user.verified && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEE8DC] border border-[#E5DED1] text-xs font-semibold text-[#173D32] self-start">
            <ShieldCheck className="w-4 h-4 text-[#B69A68]" />
            <span>حساب موثق رسمياً</span>
          </div>
        )}
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl text-sm border ${
            statusMsg.type === 'ok'
              ? 'bg-[#173D32]/10 border-[#173D32]/25 text-[#173D32]'
              : 'bg-[#79543B]/10 border-[#79543B]/30 text-[#4B3428]'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSaveProfile} className="lg:col-span-8 space-y-6">
          <div className="darb-card rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[#102C25]">المعلومات الأساسية</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#77766C] mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32] transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#77766C] mb-1">المحافظة</label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32] transition-colors"
                >
                  {IRAQI_GOVERNORATES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#77766C] mb-1">المسمى المهني</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32] transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#77766C] mb-1">رقم الهاتف</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] font-mono-num focus:outline-none focus:border-[#173D32] transition-colors"
                />
              </div>
            </div>

            {user.role === 'employer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-[#77766C] mb-1">اسم الشركة / المؤسسة</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#77766C] mb-1">القطاع</label>
                  <select
                    value={companySector}
                    onChange={(e) => setCompanySector(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  >
                    {JOB_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {user.role === 'expert' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-[#77766C] mb-1">التخصص الاستشاري</label>
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  >
                    {JOB_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#77766C] mb-1">رسوم الكورس التدريبي (د.ع)</label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] font-mono-num focus:outline-none focus:border-[#173D32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#77766C] mb-1">سنوات الخبرة</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={yearsExp}
                    onChange={(e) => setYearsExp(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] font-mono-num focus:outline-none focus:border-[#173D32]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#77766C] mb-1">النبذة التعريفية</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="عرّف عن خبرتك وأهدافك المهنية..."
                className="w-full p-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] placeholder:text-[#77766C] focus:outline-none focus:border-[#173D32] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#77766C] mb-2">المهارات المهنية</label>
              <div className="flex gap-2 mb-2.5">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="أضف مهارة (مثال: TypeScript، إدارة المشاريع)"
                  className="flex-1 h-10 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="min-h-[40px] px-4 rounded-xl bg-[#79543B] hover:bg-[#4B3428] text-sm font-medium text-white inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة</span>
                </button>
              </div>
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-[#EEE8DC]/70 border border-[#E5DED1] text-xs font-medium text-[#4B3428] hover:border-[#79543B] hover:text-[#102C25] inline-flex items-center gap-1.5 transition-colors"
                      title="انقر للحذف"
                    >
                      <span>{s}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="darb-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#EEE8DC] text-[#79543B] flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-[#102C25]">الخبرات العملية</h2>
            </div>

            {experience.length > 0 && (
              <div className="divide-y divide-[#EEE8DC]">
                {experience.map((exp) => (
                  <div key={exp.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#102C25]">{exp.role}</p>
                      <p className="text-xs text-[#79543B] font-medium mt-0.5">
                        {exp.company} · {exp.period}
                      </p>
                      {exp.summary && <p className="text-xs text-[#252D27] mt-1.5 leading-relaxed">{exp.summary}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => setExperience((prev) => prev.filter((item) => item.id !== exp.id))}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#77766C] hover:text-[#79543B] hover:bg-[#EEE8DC] transition-colors"
                      aria-label="حذف الخبرة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="p-4 rounded-xl bg-[#EEE8DC]/60 border border-[#E5DED1] space-y-3">
              <p className="text-xs font-semibold text-[#4B3428]">إضافة خبرة عملية جديدة</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={expRole}
                  onChange={(e) => setExpRole(e.target.value)}
                  placeholder="المسمى الوظيفي"
                  className="h-10 px-3 rounded-xl border border-[#E5DED1] bg-white text-xs text-[#252D27] focus:outline-none focus:border-[#173D32]"
                />
                <input
                  type="text"
                  value={expCompany}
                  onChange={(e) => setExpCompany(e.target.value)}
                  placeholder="اسم الشركة"
                  className="h-10 px-3 rounded-xl border border-[#E5DED1] bg-white text-xs text-[#252D27] focus:outline-none focus:border-[#173D32]"
                />
                <input
                  type="text"
                  value={expPeriod}
                  onChange={(e) => setExpPeriod(e.target.value)}
                  placeholder="الفترة (مثال: 2022 - 2025)"
                  className="h-10 px-3 rounded-xl border border-[#E5DED1] bg-white text-xs text-[#252D27] focus:outline-none focus:border-[#173D32]"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={expSummary}
                  onChange={(e) => setExpSummary(e.target.value)}
                  placeholder="أبرز الإنجازات والمسؤوليات (اختياري)"
                  className="flex-1 h-10 px-3 rounded-xl border border-[#E5DED1] bg-white text-xs text-[#252D27] focus:outline-none focus:border-[#173D32]"
                />
                <button
                  type="button"
                  onClick={addExperience}
                  className="h-10 px-4 rounded-xl bg-white border border-[#E5DED1] hover:border-[#79543B] text-xs font-semibold text-[#4B3428] transition-colors"
                >
                  إضافة للقائمة
                </button>
              </div>
            </div>
          </div>

          <div className="darb-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#EEE8DC] text-[#79543B] flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-[#102C25]">المؤهلات الأكاديمية</h2>
            </div>

            {education.length > 0 && (
              <div className="divide-y divide-[#EEE8DC]">
                {education.map((edu) => (
                  <div key={edu.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#102C25]">{edu.degree}</p>
                      <p className="text-xs text-[#77766C] mt-0.5">
                        {edu.institution} · {edu.year}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEducation((prev) => prev.filter((item) => item.id !== edu.id))}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#77766C] hover:text-[#79543B] hover:bg-[#EEE8DC] transition-colors"
                      aria-label="حذف المؤهل"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-4 rounded-xl bg-[#EEE8DC]/60 border border-[#E5DED1]">
              <input
                type="text"
                value={eduDegree}
                onChange={(e) => setEduDegree(e.target.value)}
                placeholder="الدرجة والتخصص"
                className="sm:col-span-2 h-10 px-3 rounded-xl border border-[#E5DED1] bg-white text-xs text-[#252D27] focus:outline-none focus:border-[#173D32]"
              />
              <input
                type="text"
                value={eduInst}
                onChange={(e) => setEduInst(e.target.value)}
                placeholder="الجامعة / المعهد"
                className="h-10 px-3 rounded-xl border border-[#E5DED1] bg-white text-xs text-[#252D27] focus:outline-none focus:border-[#173D32]"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={eduYear}
                  onChange={(e) => setEduYear(e.target.value)}
                  placeholder="السنة"
                  className="w-20 h-10 px-3 rounded-xl border border-[#E5DED1] bg-white text-xs text-[#252D27] font-mono-num focus:outline-none focus:border-[#173D32]"
                />
                <button
                  type="button"
                  onClick={addEducation}
                  className="flex-1 h-10 px-3 rounded-xl bg-white border border-[#E5DED1] hover:border-[#79543B] text-xs font-semibold text-[#4B3428] transition-colors"
                >
                  إضافة
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto min-w-[220px] h-12 px-8 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {saving ? 'جاري الحفظ...' : 'حفظ جميع التغييرات'}
          </button>
        </form>

        <div className="lg:col-span-4 space-y-6">
          <div className="darb-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#EEE8DC] text-[#173D32] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-[#102C25]">ملف السيرة الذاتية (CV)</h2>
            </div>
            <p className="text-xs text-[#77766C] leading-relaxed">
              ارفع سيرتك الذاتية بصيغة PDF أو DOCX (بحد أقصى 5 ميجابايت) لحفظها في ملفك الشخصي.
            </p>

            {user.cv_file_id || user.cv_filename ? (
              <div className="p-3.5 rounded-xl bg-[#EEE8DC]/70 border border-[#E5DED1] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#102C25] truncate">{user.cv_filename || 'السيرة الذاتية'}</p>
                  <p className="text-[11px] text-[#173D32] font-medium mt-0.5">محفوظة في الملف الشخصي</p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-[#D8C3A5] bg-[#EEE8DC]/30 text-center text-xs text-[#77766C]">
                لم يتم رفع ملف سيرة ذاتية بعد
              </div>
            )}

            <label className="w-full h-11 rounded-xl border border-[#173D32] text-[#173D32] hover:bg-[#173D32] hover:text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>{uploadingCv ? 'جاري الحفظ...' : user.cv_filename ? 'تحديث ملف السيرة الذاتية' : 'رفع السيرة الذاتية'}</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt,.png,.jpg"
                onChange={handleUploadCv}
                className="sr-only"
              />
            </label>
          </div>

          {(user.role === 'expert' || user.role === 'employer') && (
            <div className="darb-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#102C25]">توثيق الحساب</h2>
                {user.verified ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#173D32]">
                    <CheckCircle2 className="w-4 h-4 text-[#B69A68]" />
                    موثق
                  </span>
                ) : user.verification_status === 'pending' ? (
                  <span className="text-xs font-semibold text-[#79543B]">قيد المراجعة</span>
                ) : (
                  <span className="text-xs text-[#77766C]">غير موثق</span>
                )}
              </div>

              {!user.verified && (
                <form onSubmit={handleSubmitVerification} className="space-y-3">
                  <textarea
                    rows={3}
                    required
                    value={verificationNote}
                    onChange={(e) => setVerificationNote(e.target.value)}
                    placeholder={
                      user.role === 'employer'
                        ? 'أدخل رقم إجازة التأسيس أو الرابط الرسمي للشركة...'
                        : 'أدخل نبذة عن شهاداتك المعتمدة أو رابط ملفك المهني...'
                    }
                    className="w-full p-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-xs text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  />
                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-[#102C25] hover:bg-[#173D32] text-white text-xs font-semibold transition-colors"
                  >
                    {user.verification_status === 'pending' ? 'تحديث طلب التوثيق' : 'إرسال طلب التوثيق للإدارة'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
