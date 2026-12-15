import { useEffect, useState } from 'react';
import { Briefcase, Building2, CheckCircle2, Lock, ShieldCheck, UserCheck, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { IRAQI_GOVERNORATES, JOB_CATEGORIES, type UserProfile, type UserRole } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register' | 'admin';
  onClose: () => void;
  onAuthenticated: (token: string, user: UserProfile) => void;
}

export function AuthModal({ isOpen, initialMode = 'login', onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'admin'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<Exclude<UserRole, 'admin'>>('job_seeker');
  const [regGov, setRegGov] = useState<string>('بغداد');
  const [regPhone, setRegPhone] = useState('');
  const [regTitle, setRegTitle] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regSpecialty, setRegSpecialty] = useState<string>(JOB_CATEGORIES[0]);
  const [regFee, setRegFee] = useState('40000');

  // Admin status & form
  const [adminStatus, setAdminStatus] = useState<{ configured: boolean; mode: 'env' | 'claimed' | 'unclaimed' } | null>(
    null
  );
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirm, setAdminConfirm] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (!isOpen || mode !== 'admin') return;
    apiFetch<{ configured: boolean; mode: 'env' | 'claimed' | 'unclaimed' }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => setAdminStatus(null));
  }, [isOpen, mode]);

  if (!isOpen) return null;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(role: 'job_seeker' | 'expert' | 'employer') {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الدخول للحساب التجريبي.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          role: regRole,
          governorate: regGov,
          phone: regPhone,
          title: regTitle,
          company_name: regCompany,
          specialty: regSpecialty,
          consultation_fee_iqd: Number(regFee) || 40000,
        }),
      });
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الحساب.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (adminStatus?.mode === 'unclaimed' && adminPassword !== adminConfirm) {
      setError('كلمتا المرور غير متطابقتين.');
      return;
    }
    setLoading(true);
    try {
      const endpoint = adminStatus?.mode === 'unclaimed' ? '/api/auth/admin-claim' : '/api/auth/admin-login';
      const res = await apiFetch<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ password: adminPassword }),
      });
      onAuthenticated(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر دخول الإدارة.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#102C25]/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="بوابة الدخول والتسجيل"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E5DED1] shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="bg-[#102C25] text-white px-6 pt-4 pb-5 rounded-t-3xl sm:rounded-t-2xl">
          <div className="w-10 h-1.5 bg-[#D8C3A5]/40 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">منصة درب المهنية</h2>
              <p className="text-xs text-[#D8C3A5] mt-0.5">بوابة المسار الوظيفي والاستشارات في العراق</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#D8C3A5] hover:bg-[#173D32] hover:text-white transition-colors"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#EEE8DC] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'login' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#77766C] hover:text-[#252D27]'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'register' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#77766C] hover:text-[#252D27]'
              }`}
            >
              حساب جديد
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError('');
              }}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'admin' ? 'bg-[#173D32] text-white shadow-sm' : 'text-[#77766C] hover:text-[#252D27]'
              }`}
            >
              الإدارة
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#EEE8DC] border border-[#79543B]/40 text-[#4B3428] text-sm" role="alert">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <div className="space-y-5">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#252D27] mb-1.5">البريد الإلكتروني</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.iq"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#252D27] mb-1.5">كلمة المرور</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm text-[#252D27] focus:outline-none focus:border-[#173D32]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white font-semibold text-sm transition-colors disabled:opacity-60"
                >
                  {loading ? 'جاري التحقق...' : 'دخول إلى حسابي'}
                </button>
              </form>

              <div className="pt-4 border-t border-[#E5DED1]">
                <p className="text-xs font-medium text-[#77766C] mb-3">
                  تجربة فورية لحسابات المنصة (تفاعل مباشر مع قاعدة البيانات):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('job_seeker')}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E5DED1] bg-[#F7F4ED] hover:border-[#79543B] hover:bg-[#EEE8DC] text-xs font-medium text-[#252D27] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <UserCheck className="w-4 h-4 text-[#79543B]" />
                    <span>باحث عن عمل</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('expert')}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E5DED1] bg-[#F7F4ED] hover:border-[#79543B] hover:bg-[#EEE8DC] text-xs font-medium text-[#252D27] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#B69A68]" />
                    <span>خبير مهني</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin('employer')}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E5DED1] bg-[#F7F4ED] hover:border-[#79543B] hover:bg-[#EEE8DC] text-xs font-medium text-[#252D27] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Building2 className="w-4 h-4 text-[#173D32]" />
                    <span>صاحب عمل</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#252D27] mb-2">اختر نوع الحساب</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'job_seeker', label: 'باحث عن عمل', icon: Briefcase },
                    { id: 'expert', label: 'خبير مهني', icon: UserCheck },
                    { id: 'employer', label: 'صاحب عمل', icon: Building2 },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = regRole === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setRegRole(item.id as Exclude<UserRole, 'admin'>)}
                        className={`min-h-[48px] px-2 py-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-colors ${
                          active
                            ? 'border-[#173D32] bg-[#173D32] text-white'
                            : 'border-[#E5DED1] bg-[#F7F4ED] text-[#77766C] hover:border-[#79543B]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-[#B69A68]' : 'text-[#79543B]'}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#252D27] mb-1">الاسم الكامل</label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="مثال: علي حسن الشمري"
                    className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#252D27] mb-1">المحافظة</label>
                  <select
                    value={regGov}
                    onChange={(e) => setRegGov(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                  >
                    {IRAQI_GOVERNORATES.map((gov) => (
                      <option key={gov} value={gov}>
                        {gov}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#252D27] mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="ali@example.iq"
                    className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#252D27] mb-1">رقم الهاتف (اختياري)</label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0770XXXXXXX"
                    className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm font-mono-num focus:outline-none focus:border-[#173D32]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#252D27] mb-1">المسمى المهني</label>
                <input
                  type="text"
                  value={regTitle}
                  onChange={(e) => setRegTitle(e.target.value)}
                  placeholder={
                    regRole === 'employer'
                      ? 'مثال: مدير الموارد البشرية'
                      : regRole === 'expert'
                        ? 'مثال: مستشار تطوير الأعمال'
                        : 'مثال: مهندس برمجيات / محاسب مالي'
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                />
              </div>

              {regRole === 'employer' && (
                <div>
                  <label className="block text-xs font-medium text-[#252D27] mb-1">اسم الشركة أو المؤسسة</label>
                  <input
                    type="text"
                    required
                    value={regCompany}
                    onChange={(e) => setRegCompany(e.target.value)}
                    placeholder="مثال: شركة النهرين للتقنية"
                    className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                  />
                </div>
              )}

              {regRole === 'expert' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#252D27] mb-1">التخصص الاستشاري</label>
                    <select
                      value={regSpecialty}
                      onChange={(e) => setRegSpecialty(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                    >
                      {JOB_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#252D27] mb-1">رسوم الكورس التدريبي (د.ع)</label>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={regFee}
                      onChange={(e) => setRegFee(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm font-mono-num focus:outline-none focus:border-[#173D32]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#252D27] mb-1">كلمة المرور (6 أحرف فأكثر)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-[#173D32] hover:bg-[#102C25] text-white font-semibold text-sm transition-colors disabled:opacity-60"
              >
                {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب والبدء'}
              </button>
            </form>
          )}

          {mode === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div className="p-4 rounded-xl bg-[#EEE8DC] border border-[#E5DED1] flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#B69A68] shrink-0 mt-0.5" />
                <div className="text-xs text-[#252D27] leading-relaxed">
                  {adminStatus?.mode === 'unclaimed' ? (
                    <span>
                      <strong className="text-[#102C25] block mb-0.5">إعداد كلمة مرور الإدارة لأول مرة</strong>
                      لم يتم تعيين رمز الإدارة في البيئة بعد. قم بتعيين كلمة مرور خاصة بالإدارة الآن لتأمين لوحة التحكم.
                    </span>
                  ) : (
                    <span>
                      <strong className="text-[#102C25] block mb-0.5">دخول إدارة منصة درب</strong>
                      أدخل كلمة مرور الإدارة للوصول إلى إدارة المستخدمين والوظائف وطلبات التوثيق.
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#252D27] mb-1.5">
                  {adminStatus?.mode === 'unclaimed' ? 'كلمة مرور الإدارة الجديدة (8 أحرف على الأقل)' : 'كلمة مرور الإدارة'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#79543B] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={adminStatus?.mode === 'unclaimed' ? 8 : 1}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pr-10 pl-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                  />
                </div>
              </div>

              {adminStatus?.mode === 'unclaimed' && (
                <div>
                  <label className="block text-sm font-medium text-[#252D27] mb-1.5">تأكيد كلمة مرور الإدارة</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminConfirm}
                    onChange={(e) => setAdminConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E5DED1] bg-[#EEE8DC]/45 focus:bg-white text-sm focus:outline-none focus:border-[#173D32]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !adminStatus}
                className="w-full h-12 rounded-xl bg-[#102C25] hover:bg-[#173D32] text-white font-semibold text-sm transition-colors disabled:opacity-60"
              >
                {loading
                  ? 'جاري التحقق...'
                  : adminStatus?.mode === 'unclaimed'
                    ? 'حفظ كلمة المرور ودخول الإدارة'
                    : 'دخول لوحة الإدارة'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
