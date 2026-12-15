import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { db, hashPassword, initDatabase, UPLOADS_DIR, verifyPassword } from './server/db.ts';
import type { UserRole } from './src/types.ts';

dotenv.config();
initDatabase();

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.DARB_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  uid: string;
  role: UserRole;
  exp: number;
  kind?: 'session' | 'stream';
}

interface AuthedRequest extends Request {
  authUser?: {
    id: string;
    role: UserRole;
    name: string;
    email: string;
    is_suspended: number;
  };
}

function signToken(payload: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string, expectedKind: 'session' | 'stream' = 'session'): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    if (!body || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.uid || !parsed.role || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Date.now()) return null;
    if ((parsed.kind || 'session') !== expectedKind) return null;
    return parsed;
  } catch {
    return null;
  }
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// SSE client registry keyed by userId
const sseClients = new Map<string, Set<Response>>();

function pushSseEvent(userId: string, event: string, data: unknown): void {
  const clients = sseClients.get(userId);
  if (!clients || clients.size === 0) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

function createNotification(userId: string, type: string, title: string, body: string, linkTab = ''): void {
  const id = `notif_${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO notifications (id, user_id, type, title, body, link_tab, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
  ).run(id, userId, type, title, body, linkTab, createdAt);
  pushSseEvent(userId, 'notification', {
    id,
    user_id: userId,
    type,
    title,
    body,
    link_tab: linkTab,
    is_read: false,
    created_at: createdAt,
  });
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function serializeUser(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: row.role as UserRole,
    governorate: String(row.governorate || 'بغداد'),
    phone: String(row.phone || ''),
    title: String(row.title || ''),
    bio: String(row.bio || ''),
    avatar_url: String(row.avatar_url || ''),
    skills: safeParseJson<string[]>(row.skills_json, []),
    experience: safeParseJson<unknown[]>(row.experience_json, []),
    education: safeParseJson<unknown[]>(row.education_json, []),
    cv_file_id: String(row.cv_file_id || ''),
    cv_filename: String(row.cv_filename || ''),
    company_name: String(row.company_name || ''),
    company_sector: String(row.company_sector || ''),
    consultation_fee_iqd: Number(row.consultation_fee_iqd || 0),
    specialty: String(row.specialty || ''),
    years_experience: Number(row.years_experience || 0),
    rating: Number(row.rating || 4.9),
    verified: Boolean(row.verified),
    verification_status: String(row.verification_status || 'none'),
    verification_note: String(row.verification_note || ''),
    is_suspended: Boolean(row.is_suspended),
    created_at: String(row.created_at),
  };
}

function serializeJob(row: Record<string, unknown>, currentUserId?: string) {
  const jobId = String(row.id);
  let isSaved = false;
  let hasApplied = false;
  if (currentUserId) {
    const saved = db
      .prepare('SELECT 1 FROM saved_jobs WHERE user_id = ? AND job_id = ?')
      .get(currentUserId, jobId);
    isSaved = Boolean(saved);
    const applied = db
      .prepare('SELECT 1 FROM applications WHERE applicant_id = ? AND job_id = ?')
      .get(currentUserId, jobId);
    hasApplied = Boolean(applied);
  }
  const appCountRow = db
    .prepare('SELECT COUNT(*) as cnt FROM applications WHERE job_id = ?')
    .get(jobId) as { cnt: number };
  const empRow = db
    .prepare('SELECT verified FROM users WHERE id = ?')
    .get(String(row.employer_id)) as { verified: number } | undefined;

  return {
    id: jobId,
    employer_id: String(row.employer_id),
    title: String(row.title),
    company_name: String(row.company_name),
    company_verified: Boolean(empRow?.verified),
    governorate: String(row.governorate),
    work_type: String(row.work_type),
    category: String(row.category),
    salary_min_iqd: Number(row.salary_min_iqd),
    salary_max_iqd: Number(row.salary_max_iqd),
    description: String(row.description),
    requirements: safeParseJson<string[]>(row.requirements_json, []),
    benefits: safeParseJson<string[]>(row.benefits_json, []),
    status: String(row.status),
    created_at: String(row.created_at),
    is_saved: isSaved,
    has_applied: hasApplied,
    applicants_count: Number(appCountRow?.cnt || 0),
  };
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const payload = verifyToken(token, 'session');
    if (payload) {
      if (payload.uid === 'usr_admin_root' && payload.role === 'admin') {
        req.authUser = {
          id: 'usr_admin_root',
          role: 'admin',
          name: 'مدير منصة درب',
          email: 'admin@darb.iq',
          is_suspended: 0,
        };
      } else {
        const user = db
          .prepare('SELECT id, role, name, email, is_suspended FROM users WHERE id = ?')
          .get(payload.uid) as
          | { id: string; role: UserRole; name: string; email: string; is_suspended: number }
          | undefined;
        if (user && !user.is_suspended) {
          req.authUser = user;
        }
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  optionalAuth(req, res, () => {
    if (!req.authUser) {
      res.status(401).json({ error: 'يرجى تسجيل الدخول للمتابعة.' });
      return;
    }
    next();
  });
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    requireAuth(req, res, () => {
      if (!req.authUser || !roles.includes(req.authUser.role)) {
        res.status(403).json({ error: 'ليست لديك صلاحية تنفيذ هذا الإجراء.' });
        return;
      }
      next();
    });
  };
}

function ensureAdminUserRecord(): void {
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get('usr_admin_root');
  if (!existing) {
    // Store an unusable placeholder in users table; real admin verification checks env or app_settings hash
    db.prepare(
      `INSERT INTO users (
        id, name, email, password_hash, role, governorate, title, bio, verified, verification_status, created_at
      ) VALUES (?, ?, ?, ?, 'admin', 'بغداد', 'إدارة منصة درب', 'حساب إدارة المنصة والإشراف على التوثيق والوظائف.', 1, 'approved', ?)`
    ).run('usr_admin_root', 'مدير منصة درب', 'admin@darb.iq', 'ENV_OR_CLAIMED_ONLY', new Date().toISOString());
  }
}

async function startServer() {
  ensureAdminUserRecord();

  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public overview stats for onboarding/home
  app.get('/api/public/highlights', (_req, res) => {
    const jobsCount = (db.prepare("SELECT COUNT(*) as c FROM jobs WHERE status = 'active'").get() as { c: number }).c;
    const expertsCount = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'expert' AND is_suspended = 0").get() as { c: number }).c;
    const employersCount = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'employer' AND is_suspended = 0").get() as { c: number }).c;
    res.json({ jobsCount, expertsCount, employersCount });
  });

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    const {
      name,
      email,
      password,
      role,
      governorate,
      phone,
      title,
      company_name,
      specialty,
      consultation_fee_iqd,
    } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'يرجى إدخال الاسم الكامل (حرفان على الأقل).' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' });
      return;
    }
    if (!['job_seeker', 'expert', 'employer'].includes(String(role))) {
      res.status(400).json({ error: 'نوع الحساب غير صالح للتسجيل المباشر.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'هذا البريد الإلكتروني مسجل مسبقاً.' });
      return;
    }

    const id = `usr_${crypto.randomUUID()}`;
    const passHash = hashPassword(password);
    const createdAt = new Date().toISOString();
    const cleanRole = role as UserRole;
    const cleanGov = typeof governorate === 'string' && governorate.trim() ? governorate.trim() : 'بغداد';
    const cleanTitle =
      typeof title === 'string' && title.trim()
        ? title.trim()
        : cleanRole === 'employer'
          ? 'ممثل التوظيف'
          : cleanRole === 'expert'
            ? 'مستشار مهني'
            : 'باحث عن عمل';
    const cleanCompany = cleanRole === 'employer' && typeof company_name === 'string' ? company_name.trim() : '';
    const cleanSpecialty = cleanRole === 'expert' && typeof specialty === 'string' ? specialty.trim() : '';
    const cleanFee =
      cleanRole === 'expert' && Number.isFinite(Number(consultation_fee_iqd))
        ? Math.max(0, Math.round(Number(consultation_fee_iqd)))
        : cleanRole === 'expert'
          ? 40000
          : 0;

    const verificationStatus = cleanRole === 'job_seeker' ? 'none' : 'pending';

    db.prepare(
      `INSERT INTO users (
        id, name, email, password_hash, role, governorate, phone, title, bio,
        company_name, specialty, consultation_fee_iqd, verified, verification_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, 0, ?, ?)`
    ).run(
      id,
      name.trim(),
      cleanEmail,
      passHash,
      cleanRole,
      cleanGov,
      typeof phone === 'string' ? phone.trim() : '',
      cleanTitle,
      cleanCompany,
      cleanSpecialty,
      cleanFee,
      verificationStatus,
      createdAt
    );

    createNotification(
      id,
      'welcome',
      'أهلاً بك في منصة درب',
      'تم إنشاء حسابك بنجاح. أكمل ملفك الشخصي لتعزيز فرصك في السوق العراقي.',
      'profile'
    );

    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as Record<string, unknown>;
    const token = signToken({ uid: id, role: cleanRole, exp: Date.now() + 7 * 24 * 3600_000, kind: 'session' });
    res.status(201).json({ token, user: serializeUser(row) });
  });

  // Auth: Login (non-admin accounts)
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as Record<string, unknown> | undefined;
    if (!row || row.role === 'admin') {
      res.status(401).json({ error: 'بيانات الدخول غير صحيحة.' });
      return;
    }
    if (row.is_suspended) {
      res.status(403).json({ error: 'تم تعليق هذا الحساب مؤقتاً من قبل الإدارة.' });
      return;
    }
    if (!verifyPassword(password, String(row.password_hash))) {
      res.status(401).json({ error: 'بيانات الدخول غير صحيحة.' });
      return;
    }
    const token = signToken({
      uid: String(row.id),
      role: row.role as UserRole,
      exp: Date.now() + 7 * 24 * 3600_000,
      kind: 'session',
    });
    res.json({ token, user: serializeUser(row) });
  });

  // Auth: 1-Click Demo Login for non-admin showcase roles
  app.post('/api/auth/demo', (req, res) => {
    const { role } = req.body ?? {};
    const map: Record<string, string> = {
      job_seeker: 'usr_seeker_ahmed',
      expert: 'usr_expert_zaid',
      employer: 'usr_emp_dijlah',
    };
    const targetId = map[String(role)];
    if (!targetId) {
      res.status(400).json({ error: 'حساب التجربة السريع متاح للباحث عن عمل والخبير وصاحب العمل فقط.' });
      return;
    }
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'حساب التجربة غير متوفر.' });
      return;
    }
    const token = signToken({
      uid: String(row.id),
      role: row.role as UserRole,
      exp: Date.now() + 7 * 24 * 3600_000,
      kind: 'session',
    });
    res.json({ token, user: serializeUser(row) });
  });

  // Admin Auth Status (env override vs claimed hash vs unclaimed first-run)
  app.get('/api/auth/admin-status', (_req, res) => {
    const envCode = (process.env.DARB_ADMIN_PASSCODE || '').trim();
    if (envCode.length > 0) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    const claimed = db.prepare("SELECT value FROM app_settings WHERE key = 'admin_password_hash'").get() as
      | { value: string }
      | undefined;
    if (claimed && claimed.value) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unclaimed' });
  });

  // Admin First-Run Claim (one-time bootstrap when DARB_ADMIN_PASSCODE is unset and unclaimed)
  app.post('/api/auth/admin-claim', (req, res) => {
    const envCode = (process.env.DARB_ADMIN_PASSCODE || '').trim();
    if (envCode.length > 0) {
      res.status(409).json({ error: 'تم تعيين رمز الإدارة مسبقاً عبر إعدادات البيئة.' });
      return;
    }
    const existing = db.prepare("SELECT value FROM app_settings WHERE key = 'admin_password_hash'").get();
    if (existing) {
      res.status(409).json({ error: 'تم إعداد كلمة مرور الإدارة مسبقاً.' });
      return;
    }
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'يجب أن تتكون كلمة مرور الإدارة من 8 أحرف على الأقل.' });
      return;
    }
    const hash = hashPassword(password);
    const result = db
      .prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('admin_password_hash', ?)")
      .run(hash);
    if (result.changes === 0) {
      res.status(409).json({ error: 'تم إعداد كلمة مرور الإدارة مسبقاً.' });
      return;
    }
    ensureAdminUserRecord();
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get('usr_admin_root') as Record<string, unknown>;
    const token = signToken({
      uid: 'usr_admin_root',
      role: 'admin',
      exp: Date.now() + 24 * 3600_000,
      kind: 'session',
    });
    res.status(201).json({ token, user: serializeUser(row) });
  });

  // Admin Login
  app.post('/api/auth/admin-login', (req, res) => {
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'يرجى إدخال رمز أو كلمة مرور الإدارة.' });
      return;
    }
    const envCode = (process.env.DARB_ADMIN_PASSCODE || '').trim();
    let valid = false;
    if (envCode.length > 0) {
      valid = constantTimeStringMatch(password, envCode);
    } else {
      const claimed = db.prepare("SELECT value FROM app_settings WHERE key = 'admin_password_hash'").get() as
        | { value: string }
        | undefined;
      if (!claimed) {
        res.status(400).json({ error: 'لم يتم إعداد كلمة مرور الإدارة بعد.' });
        return;
      }
      valid = verifyPassword(password, claimed.value);
    }
    if (!valid) {
      res.status(401).json({ error: 'كلمة مرور الإدارة غير صحيحة.' });
      return;
    }
    ensureAdminUserRecord();
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get('usr_admin_root') as Record<string, unknown>;
    const token = signToken({
      uid: 'usr_admin_root',
      role: 'admin',
      exp: Date.now() + 24 * 3600_000,
      kind: 'session',
    });
    res.json({ token, user: serializeUser(row) });
  });

  // Current User
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.authUser!.id) as Record<string, unknown>;
    res.json({ user: serializeUser(row) });
  });

  // Update Profile & CV Info
  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.authUser!.id;
    const {
      name,
      governorate,
      phone,
      title,
      bio,
      skills,
      experience,
      education,
      company_name,
      company_sector,
      specialty,
      consultation_fee_iqd,
      years_experience,
    } = req.body ?? {};

    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(uid) as Record<string, unknown>;
    if (!current) {
      res.status(404).json({ error: 'الحساب غير موجود.' });
      return;
    }

    const nextName = typeof name === 'string' && name.trim().length >= 2 ? name.trim() : String(current.name);
    const nextGov = typeof governorate === 'string' && governorate.trim() ? governorate.trim() : String(current.governorate);
    const nextPhone = typeof phone === 'string' ? phone.trim() : String(current.phone || '');
    const nextTitle = typeof title === 'string' ? title.trim() : String(current.title || '');
    const nextBio = typeof bio === 'string' ? bio.trim() : String(current.bio || '');
    const nextSkills = Array.isArray(skills) ? JSON.stringify(skills.map(String).slice(0, 20)) : String(current.skills_json || '[]');
    const nextExp = Array.isArray(experience) ? JSON.stringify(experience.slice(0, 15)) : String(current.experience_json || '[]');
    const nextEdu = Array.isArray(education) ? JSON.stringify(education.slice(0, 10)) : String(current.education_json || '[]');
    const nextCompany = typeof company_name === 'string' ? company_name.trim() : String(current.company_name || '');
    const nextSector = typeof company_sector === 'string' ? company_sector.trim() : String(current.company_sector || '');
    const nextSpecialty = typeof specialty === 'string' ? specialty.trim() : String(current.specialty || '');
    const nextFee =
      consultation_fee_iqd !== undefined && Number.isFinite(Number(consultation_fee_iqd))
        ? Math.max(0, Math.round(Number(consultation_fee_iqd)))
        : Number(current.consultation_fee_iqd || 0);
    const nextYears =
      years_experience !== undefined && Number.isFinite(Number(years_experience))
        ? Math.max(0, Math.min(60, Math.round(Number(years_experience))))
        : Number(current.years_experience || 0);

    db.prepare(
      `UPDATE users SET
        name = ?, governorate = ?, phone = ?, title = ?, bio = ?,
        skills_json = ?, experience_json = ?, education_json = ?,
        company_name = ?, company_sector = ?, specialty = ?,
        consultation_fee_iqd = ?, years_experience = ?
       WHERE id = ?`
    ).run(
      nextName,
      nextGov,
      nextPhone,
      nextTitle,
      nextBio,
      nextSkills,
      nextExp,
      nextEdu,
      nextCompany,
      nextSector,
      nextSpecialty,
      nextFee,
      nextYears,
      uid
    );

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(uid) as Record<string, unknown>;
    res.json({ user: serializeUser(updated) });
  });

  // Request Verification (for Experts / Employers)
  app.post('/api/profile/verification-request', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.authUser!.id;
    const { note } = req.body ?? {};
    const cleanNote = typeof note === 'string' ? note.trim().slice(0, 500) : '';
    if (cleanNote.length < 5) {
      res.status(400).json({ error: 'يرجى كتابة نبذة توضيحية أو رقم التسجيل/الشهادة لطلب التوثيق.' });
      return;
    }
    db.prepare("UPDATE users SET verification_status = 'pending', verification_note = ? WHERE id = ?").run(cleanNote, uid);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(uid) as Record<string, unknown>;
    res.json({ user: serializeUser(updated) });
  });

  // File Upload (CV PDF/DOCX/TXT/Image stored safely on server)
  app.post('/api/files/upload', requireAuth, (req: AuthedRequest, res) => {
    const { filename, mimeType, dataBase64, purpose } = req.body ?? {};
    if (typeof filename !== 'string' || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'ملف غير صالح.' });
      return;
    }
    const allowedMimes = new Set([
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'image/png',
      'image/jpeg',
    ]);
    const safeMime = typeof mimeType === 'string' && allowedMimes.has(mimeType) ? mimeType : 'application/pdf';
    const rawBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] || '' : dataBase64;
    const buffer = Buffer.from(rawBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'حجم الملف يجب أن لا يتجاوز 5 ميجابايت.' });
      return;
    }

    const fileId = `file_${crypto.randomUUID()}`;
    const ext = path.extname(filename).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 10) || '.pdf';
    const storedName = `${fileId}${ext}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, storedName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'مسار الملف غير آمن.' });
      return;
    }
    fs.writeFileSync(resolvedPath, buffer);

    const safeOriginalName = path.basename(filename).slice(0, 120) || 'CV.pdf';
    const createdAt = new Date().toISOString();
    db.prepare(
      'INSERT INTO files (id, owner_id, original_name, mime_type, size_bytes, stored_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(fileId, req.authUser!.id, safeOriginalName, safeMime, buffer.length, storedName, createdAt);

    if (purpose === 'cv') {
      db.prepare('UPDATE users SET cv_file_id = ?, cv_filename = ? WHERE id = ?').run(
        fileId,
        safeOriginalName,
        req.authUser!.id
      );
    }

    res.status(201).json({
      file_id: fileId,
      filename: safeOriginalName,
      size_bytes: buffer.length,
    });
  });

  app.get('/api/files/:id', requireAuth, (req: AuthedRequest, res) => {
    const fileRow = db.prepare('SELECT * FROM files WHERE id = ?').get(String(req.params.id)) as
      | { id: string; original_name: string; mime_type: string; stored_name: string }
      | undefined;
    if (!fileRow) {
      res.status(404).json({ error: 'الملف غير موجود.' });
      return;
    }
    const resolvedPath = path.resolve(UPLOADS_DIR, fileRow.stored_name);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'الملف غير موجود على الخادم.' });
      return;
    }
    res.setHeader('Content-Type', fileRow.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(fileRow.original_name)}`);
    fs.createReadStream(resolvedPath).pipe(res);
  });

  // Jobs: List & Filter
  app.get('/api/jobs', optionalAuth, (req: AuthedRequest, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const governorate = typeof req.query.governorate === 'string' ? req.query.governorate.trim() : '';
    const workType = typeof req.query.work_type === 'string' ? req.query.work_type.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const minSalary = Number(req.query.min_salary || 0);
    const savedOnly = req.query.saved_only === 'true';

    const clauses: string[] = ["status = 'active'"];
    const params: (string | number)[] = [];

    if (q) {
      clauses.push('(title LIKE ? OR company_name LIKE ? OR description LIKE ? OR category LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (governorate && governorate !== 'الكل') {
      clauses.push('governorate = ?');
      params.push(governorate);
    }
    if (workType && workType !== 'الكل') {
      clauses.push('work_type = ?');
      params.push(workType);
    }
    if (category && category !== 'الكل') {
      clauses.push('category = ?');
      params.push(category);
    }
    if (Number.isFinite(minSalary) && minSalary > 0) {
      clauses.push('salary_max_iqd >= ?');
      params.push(minSalary);
    }

    const sql = `SELECT * FROM jobs WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC`;
    const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
    let jobs = rows.map((r) => serializeJob(r, req.authUser?.id));
    if (savedOnly && req.authUser) {
      jobs = jobs.filter((j) => j.is_saved);
    }
    res.json({ jobs });
  });

  // Job Details
  app.get('/api/jobs/:id', optionalAuth, (req: AuthedRequest, res) => {
    const row = db.prepare('SELECT * FROM jobs WHERE id = ?').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'الوظيفة غير موجودة.' });
      return;
    }
    const employerRow = db
      .prepare('SELECT id, name, company_name, company_sector, governorate, bio, verified FROM users WHERE id = ?')
      .get(String(row.employer_id)) as Record<string, unknown> | undefined;
    res.json({
      job: serializeJob(row, req.authUser?.id),
      employer: employerRow || null,
    });
  });

  // Create Job (Employer or Admin)
  app.post('/api/jobs', requireRole('employer', 'admin'), (req: AuthedRequest, res) => {
    const {
      title,
      company_name,
      governorate,
      work_type,
      category,
      salary_min_iqd,
      salary_max_iqd,
      description,
      requirements,
      benefits,
    } = req.body ?? {};

    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'يرجى إدخال المسمى الوظيفي.' });
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 15) {
      res.status(400).json({ error: 'يرجى إدخال وصف وظيفي واضح (15 حرفاً على الأقل).' });
      return;
    }

    const empRow = db.prepare('SELECT company_name, verified FROM users WHERE id = ?').get(req.authUser!.id) as {
      company_name: string;
      verified: number;
    };
    const finalCompany =
      typeof company_name === 'string' && company_name.trim()
        ? company_name.trim()
        : empRow?.company_name || req.authUser!.name;
    const minSal = Math.max(0, Math.round(Number(salary_min_iqd || 600000)));
    const maxSal = Math.max(minSal, Math.round(Number(salary_max_iqd || minSal + 400000)));
    const reqList = Array.isArray(requirements) ? requirements.map(String).filter(Boolean) : [];
    const benList = Array.isArray(benefits) ? benefits.map(String).filter(Boolean) : [];
    const id = `job_${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();
    // Verified employers & admins publish immediately; unverified go to active/pending based on role
    const status = req.authUser!.role === 'admin' || empRow?.verified ? 'active' : 'pending';

    db.prepare(
      `INSERT INTO jobs (
        id, employer_id, title, company_name, governorate, work_type, category,
        salary_min_iqd, salary_max_iqd, description, requirements_json, benefits_json, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.authUser!.id,
      title.trim(),
      finalCompany,
      typeof governorate === 'string' && governorate.trim() ? governorate.trim() : 'بغداد',
      typeof work_type === 'string' && work_type.trim() ? work_type.trim() : 'دوام كامل',
      typeof category === 'string' && category.trim() ? category.trim() : 'تقنية المعلومات والبرمجة',
      minSal,
      maxSal,
      description.trim(),
      JSON.stringify(reqList),
      JSON.stringify(benList),
      status,
      createdAt
    );

    const created = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ job: serializeJob(created, req.authUser!.id) });
  });

  // Update Job Status / Edit (Employer owner or Admin)
  app.patch('/api/jobs/:id', requireRole('employer', 'admin'), (req: AuthedRequest, res) => {
    const jobId = String(req.params.id);
    const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'الوظيفة غير موجودة.' });
      return;
    }
    if (req.authUser!.role !== 'admin' && existing.employer_id !== req.authUser!.id) {
      res.status(403).json({ error: 'لا يمكنك تعديل وظيفة لا تملكها.' });
      return;
    }
    const { status } = req.body ?? {};
    const nextStatus =
      status === 'active' || status === 'closed' || status === 'pending'
        ? status === 'active' && req.authUser!.role !== 'admin' && existing.status === 'pending'
          ? 'pending'
          : status
        : String(existing.status);

    db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(nextStatus, jobId);
    const updated = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId) as Record<string, unknown>;
    res.json({ job: serializeJob(updated, req.authUser!.id) });
  });

  // Save / Unsave Job
  app.post('/api/jobs/:id/save', requireAuth, (req: AuthedRequest, res) => {
    const jobId = String(req.params.id);
    const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
    if (!job) {
      res.status(404).json({ error: 'الوظيفة غير موجودة.' });
      return;
    }
    const existing = db
      .prepare('SELECT 1 FROM saved_jobs WHERE user_id = ? AND job_id = ?')
      .get(req.authUser!.id, jobId);
    if (existing) {
      db.prepare('DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?').run(req.authUser!.id, jobId);
      res.json({ saved: false });
    } else {
      db.prepare('INSERT INTO saved_jobs (user_id, job_id, created_at) VALUES (?, ?, ?)').run(
        req.authUser!.id,
        jobId,
        new Date().toISOString()
      );
      res.json({ saved: true });
    }
  });

  // Apply to Job
  app.post('/api/jobs/:id/apply', requireAuth, (req: AuthedRequest, res) => {
    if (req.authUser!.role !== 'job_seeker') {
      res.status(403).json({ error: 'التقديم متاح لحسابات الباحثين عن عمل.' });
      return;
    }
    const jobId = String(req.params.id);
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId) as Record<string, unknown> | undefined;
    if (!job || job.status !== 'active') {
      res.status(404).json({ error: 'هذه الوظيفة غير متاحة للتقديم حالياً.' });
      return;
    }
    const dup = db
      .prepare('SELECT id FROM applications WHERE job_id = ? AND applicant_id = ?')
      .get(jobId, req.authUser!.id);
    if (dup) {
      res.status(409).json({ error: 'لقد قدمت على هذه الوظيفة مسبقاً.' });
      return;
    }

    const userRow = db.prepare('SELECT cv_file_id, cv_filename FROM users WHERE id = ?').get(req.authUser!.id) as {
      cv_file_id: string;
      cv_filename: string;
    };
    const { cover_note, cv_file_id, cv_filename } = req.body ?? {};
    const appId = `app_${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO applications (id, job_id, applicant_id, cover_note, cv_file_id, cv_filename, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(
      appId,
      jobId,
      req.authUser!.id,
      typeof cover_note === 'string' ? cover_note.trim().slice(0, 1000) : '',
      typeof cv_file_id === 'string' && cv_file_id ? cv_file_id : userRow?.cv_file_id || '',
      typeof cv_filename === 'string' && cv_filename ? cv_filename : userRow?.cv_filename || 'السيرة الذاتية من الملف الشخصي',
      createdAt
    );

    createNotification(
      String(job.employer_id),
      'application',
      'طلب توظيف جديد',
      `تقدم ${req.authUser!.name} لوظيفة "${String(job.title)}".`,
      'employer'
    );

    res.status(201).json({ id: appId, status: 'pending' });
  });

  // Seeker's Applications
  app.get('/api/applications/mine', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT a.*, j.title as job_title, j.company_name, j.governorate, j.salary_min_iqd, j.salary_max_iqd
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE a.applicant_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(req.authUser!.id) as Record<string, unknown>[];
    res.json({ applications: rows });
  });

  // Employer Dashboard: Jobs & Applicants
  app.get('/api/employer/jobs', requireRole('employer', 'admin'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM jobs WHERE employer_id = ? ORDER BY created_at DESC')
      .all(req.authUser!.id) as Record<string, unknown>[];
    res.json({ jobs: rows.map((r) => serializeJob(r, req.authUser!.id)) });
  });

  app.get('/api/employer/applications', requireRole('employer', 'admin'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT a.*, j.title as job_title, j.company_name,
                u.name as applicant_name, u.title as applicant_title, u.email as applicant_email,
                u.governorate as applicant_governorate, u.skills_json as applicant_skills_json
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN users u ON u.id = a.applicant_id
         WHERE j.employer_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(req.authUser!.id) as Record<string, unknown>[];
    const applications = rows.map((r) => ({
      ...r,
      applicant_skills: safeParseJson<string[]>(r.applicant_skills_json, []),
    }));
    res.json({ applications });
  });

  app.patch('/api/employer/applications/:id', requireRole('employer', 'admin'), (req: AuthedRequest, res) => {
    const appId = String(req.params.id);
    const row = db
      .prepare(
        `SELECT a.*, j.employer_id, j.title as job_title, j.company_name
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE a.id = ?`
      )
      .get(appId) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'الطلب غير موجود.' });
      return;
    }
    if (req.authUser!.role !== 'admin' && row.employer_id !== req.authUser!.id) {
      res.status(403).json({ error: 'لا تملك صلاحية تعديل هذا الطلب.' });
      return;
    }
    const { status } = req.body ?? {};
    if (!['pending', 'shortlisted', 'accepted', 'rejected'].includes(String(status))) {
      res.status(400).json({ error: 'حالة غير صالحة.' });
      return;
    }
    db.prepare('UPDATE applications SET status = ? WHERE id = ?').run(String(status), appId);

    const statusLabels: Record<string, string> = {
      shortlisted: 'تم إدراجك في القائمة المختصرة',
      accepted: 'تهانينا! تم قبول طلب التوظيف الخاص بك',
      rejected: 'تحديث بخصوص طلب التوظيف',
      pending: 'طلبك قيد المراجعة',
    };
    createNotification(
      String(row.applicant_id),
      'application',
      statusLabels[String(status)] || 'تحديث طلب التوظيف',
      `بخصوص وظيفة "${String(row.job_title)}" في ${String(row.company_name)}.`,
      'jobs'
    );
    res.json({ ok: true, status });
  });

  // Experts Directory
  app.get('/api/experts', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const governorate = typeof req.query.governorate === 'string' ? req.query.governorate.trim() : '';
    const specialty = typeof req.query.specialty === 'string' ? req.query.specialty.trim() : '';

    const clauses: string[] = ["role = 'expert'", 'is_suspended = 0'];
    const params: string[] = [];
    if (q) {
      clauses.push('(name LIKE ? OR title LIKE ? OR specialty LIKE ? OR bio LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like, like);
    }
    if (governorate && governorate !== 'الكل') {
      clauses.push('governorate = ?');
      params.push(governorate);
    }
    if (specialty && specialty !== 'الكل') {
      clauses.push('specialty = ?');
      params.push(specialty);
    }

    const rows = db
      .prepare(`SELECT * FROM users WHERE ${clauses.join(' AND ')} ORDER BY verified DESC, rating DESC`)
      .all(...params) as Record<string, unknown>[];
    res.json({ experts: rows.map(serializeUser) });
  });

  // Book Free Consultation (up to 4), Paid Consultation, or Paid Course Enrollment
  app.post('/api/consultations', requireAuth, (req: AuthedRequest, res) => {
    const { expert_id, booking_type, topic, scheduled_date, scheduled_time, notes } = req.body ?? {};
    const expert = db
      .prepare("SELECT * FROM users WHERE id = ? AND role = 'expert' AND is_suspended = 0")
      .get(String(expert_id)) as Record<string, unknown> | undefined;
    if (!expert) {
      res.status(404).json({ error: 'الخبير غير موجود.' });
      return;
    }
    if (expert.id === req.authUser!.id) {
      res.status(400).json({ error: 'لا يمكنك الحجز مع نفسك.' });
      return;
    }
    if (typeof topic !== 'string' || topic.trim().length < 4) {
      res.status(400).json({ error: 'يرجى تحديد الموضوع أو اسم الكورس.' });
      return;
    }
    if (typeof scheduled_date !== 'string' || !scheduled_date.trim() || typeof scheduled_time !== 'string' || !scheduled_time.trim()) {
      res.status(400).json({ error: 'يرجى اختيار التاريخ والوقت المناسبين.' });
      return;
    }

    const FREE_CONSULTATION_LIMIT = 4;
    const freeCountRow = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM consultations WHERE seeker_id = ? AND fee_iqd = 0 AND status != 'cancelled'"
      )
      .get(req.authUser!.id) as { cnt: number };
    const freeUsed = Number(freeCountRow?.cnt || 0);

    const isCourse = booking_type === 'course';
    const isPaidConsultation = booking_type === 'paid_consultation';

    if (!isCourse && !isPaidConsultation && freeUsed >= FREE_CONSULTATION_LIMIT) {
      res.status(400).json({
        error:
          'لقد استهلكت جميع الاستشارات المجانية الأربع. يرجى اختيار الدفع لحجز الاستشارة أو التسجيل في الكورس التدريبي.',
        code: 'FREE_LIMIT_REACHED',
        free_consultations_used: freeUsed,
        free_consultations_limit: FREE_CONSULTATION_LIMIT,
      });
      return;
    }

    const id = `cons_${crypto.randomUUID()}`;
    const expertFee = Number(expert.consultation_fee_iqd || 40000);
    const fee = isCourse || isPaidConsultation ? expertFee : 0;
    const createdAt = new Date().toISOString();

    db.prepare(
      `INSERT INTO consultations (id, seeker_id, expert_id, topic, scheduled_date, scheduled_time, notes, fee_iqd, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(
      id,
      req.authUser!.id,
      String(expert.id),
      topic.trim().slice(0, 200),
      scheduled_date.trim(),
      scheduled_time.trim(),
      typeof notes === 'string' ? notes.trim().slice(0, 1000) : '',
      fee,
      createdAt
    );

    createNotification(
      String(expert.id),
      'consultation',
      isCourse
        ? 'طلب تسجيل جديد في الكورس التدريبي'
        : isPaidConsultation
          ? 'طلب استشارة مدفوعة جديد'
          : 'طلب استشارة مجانية جديد',
      isCourse
        ? `طلب ${req.authUser!.name} التسجيل في الكورس "${topic.trim()}" بتاريخ ${scheduled_date}.`
        : `طلب ${req.authUser!.name} حجز ${isPaidConsultation ? 'استشارة مدفوعة' : 'استشارة مجانية'} حول "${topic.trim()}" بتاريخ ${scheduled_date}.`,
      'experts'
    );

    res.status(201).json({
      id,
      fee_iqd: fee,
      status: 'pending',
      free_consultations_used: fee === 0 ? freeUsed + 1 : freeUsed,
      free_consultations_limit: FREE_CONSULTATION_LIMIT,
    });
  });

  // List User Consultations (as Seeker or as Expert)
  app.get('/api/consultations', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.authUser!.id;
    const FREE_CONSULTATION_LIMIT = 4;
    const rows = db
      .prepare(
        `SELECT c.*,
                s.name as seeker_name, s.title as seeker_title,
                e.name as expert_name, e.title as expert_title, e.avatar_url as expert_avatar
         FROM consultations c
         JOIN users s ON s.id = c.seeker_id
         JOIN users e ON e.id = c.expert_id
         WHERE c.seeker_id = ? OR c.expert_id = ?
         ORDER BY c.created_at DESC`
      )
      .all(uid, uid) as Record<string, unknown>[];
    const freeCountRow = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM consultations WHERE seeker_id = ? AND fee_iqd = 0 AND status != 'cancelled'"
      )
      .get(uid) as { cnt: number };
    res.json({
      consultations: rows,
      free_consultations_used: Number(freeCountRow?.cnt || 0),
      free_consultations_limit: FREE_CONSULTATION_LIMIT,
    });
  });

  // Update Consultation Status
  app.patch('/api/consultations/:id', requireAuth, (req: AuthedRequest, res) => {
    const cid = String(req.params.id);
    const row = db.prepare('SELECT * FROM consultations WHERE id = ?').get(cid) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'الاستشارة غير موجودة.' });
      return;
    }
    const uid = req.authUser!.id;
    const isExpert = row.expert_id === uid;
    const isSeeker = row.seeker_id === uid;
    if (!isExpert && !isSeeker && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'غير مصرح لك بتحديث هذه الاستشارة.' });
      return;
    }
    const { status } = req.body ?? {};
    if (!['confirmed', 'completed', 'cancelled'].includes(String(status))) {
      res.status(400).json({ error: 'حالة غير صالحة.' });
      return;
    }
    if ((status === 'confirmed' || status === 'completed') && !isExpert && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'تأكيد أو إكمال الجلسة متاح للخبير فقط.' });
      return;
    }
    db.prepare('UPDATE consultations SET status = ? WHERE id = ?').run(String(status), cid);

    const targetNotifyUser = isExpert ? String(row.seeker_id) : String(row.expert_id);
    const statusMap: Record<string, string> = {
      confirmed: 'تم تأكيد موعد الاستشارة المهنية',
      completed: 'تم إكمال جلسة الاستشارة المهنية',
      cancelled: 'تم إلغاء جلسة الاستشارة',
    };
    createNotification(
      targetNotifyUser,
      'consultation',
      statusMap[String(status)] || 'تحديث الاستشارة',
      `بخصوص جلسة "${String(row.topic)}" بتاريخ ${String(row.scheduled_date)}.`,
      'experts'
    );

    res.json({ ok: true, status });
  });

  // Messaging: List Threads
  app.get('/api/messages/threads', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.authUser!.id;
    const rows = db
      .prepare(
        `SELECT m.*,
                CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END as partner_id
         FROM messages m
         WHERE m.sender_id = ? OR m.receiver_id = ?
         ORDER BY m.created_at DESC`
      )
      .all(uid, uid, uid) as Record<string, unknown>[];

    const threadsMap = new Map<
      string,
      {
        partner_id: string;
        last_message: string;
        last_message_at: string;
        unread_count: number;
      }
    >();

    for (const r of rows) {
      const pid = String(r.partner_id);
      const existing = threadsMap.get(pid);
      const isUnread = r.receiver_id === uid && !r.is_read ? 1 : 0;
      if (!existing) {
        threadsMap.set(pid, {
          partner_id: pid,
          last_message: String(r.content),
          last_message_at: String(r.created_at),
          unread_count: isUnread,
        });
      } else {
        existing.unread_count += isUnread;
      }
    }

    const threads = [];
    for (const t of threadsMap.values()) {
      const partner = db
        .prepare('SELECT id, name, role, title, avatar_url, verified FROM users WHERE id = ?')
        .get(t.partner_id) as Record<string, unknown> | undefined;
      if (partner) {
        threads.push({
          ...t,
          partner_name: String(partner.name),
          partner_role: partner.role as UserRole,
          partner_title: String(partner.title || ''),
          partner_avatar: String(partner.avatar_url || ''),
          partner_verified: Boolean(partner.verified),
        });
      }
    }
    res.json({ threads });
  });

  // Messaging: Get Partner Profile & Conversation
  app.get('/api/messages/:partnerId', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.authUser!.id;
    const pid = String(req.params.partnerId);
    const partner = db
      .prepare('SELECT id, name, role, title, avatar_url, verified, governorate FROM users WHERE id = ?')
      .get(pid) as Record<string, unknown> | undefined;
    if (!partner) {
      res.status(404).json({ error: 'المستخدم غير موجود.' });
      return;
    }

    db.prepare('UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0').run(pid, uid);

    const rows = db
      .prepare(
        `SELECT * FROM messages
         WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
         ORDER BY created_at ASC`
      )
      .all(uid, pid, pid, uid) as Record<string, unknown>[];

    res.json({
      partner: {
        id: String(partner.id),
        name: String(partner.name),
        role: partner.role,
        title: String(partner.title || ''),
        avatar_url: String(partner.avatar_url || ''),
        verified: Boolean(partner.verified),
        governorate: String(partner.governorate || ''),
      },
      messages: rows.map((r) => ({
        id: String(r.id),
        sender_id: String(r.sender_id),
        receiver_id: String(r.receiver_id),
        content: String(r.content),
        is_read: Boolean(r.is_read),
        created_at: String(r.created_at),
      })),
    });
  });

  // Messaging: Send Message + Push Real-time SSE
  app.post('/api/messages', requireAuth, (req: AuthedRequest, res) => {
    const { receiver_id, content } = req.body ?? {};
    const uid = req.authUser!.id;
    if (typeof receiver_id !== 'string' || !receiver_id || receiver_id === uid) {
      res.status(400).json({ error: 'المستلم غير صالح.' });
      return;
    }
    if (typeof content !== 'string' || !content.trim()) {
      res.status(400).json({ error: 'لا يمكن إرسال رسالة فارغة.' });
      return;
    }
    const receiver = db.prepare('SELECT id, name FROM users WHERE id = ?').get(receiver_id);
    if (!receiver) {
      res.status(404).json({ error: 'المستلم غير موجود.' });
      return;
    }

    const msgId = `msg_${crypto.randomUUID()}`;
    const createdAt = new Date().toISOString();
    const cleanContent = content.trim().slice(0, 2000);

    db.prepare(
      'INSERT INTO messages (id, sender_id, receiver_id, content, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)'
    ).run(msgId, uid, receiver_id, cleanContent, createdAt);

    const msgPayload = {
      id: msgId,
      sender_id: uid,
      receiver_id,
      content: cleanContent,
      is_read: false,
      created_at: createdAt,
    };

    pushSseEvent(receiver_id, 'message', msgPayload);
    createNotification(
      receiver_id,
      'message',
      `رسالة جديدة من ${req.authUser!.name}`,
      cleanContent.slice(0, 90),
      'messages'
    );

    res.status(201).json({ message: msgPayload });
  });

  // SSE Stream Ticket (avoids placing main Bearer token in EventSource URL)
  app.post('/api/stream-ticket', requireAuth, (req: AuthedRequest, res) => {
    const ticket = signToken({
      uid: req.authUser!.id,
      role: req.authUser!.role,
      exp: Date.now() + 60_000,
      kind: 'stream',
    });
    res.json({ ticket });
  });

  app.get('/api/stream', (req, res) => {
    const ticket = typeof req.query.ticket === 'string' ? req.query.ticket : '';
    const payload = verifyToken(ticket, 'stream');
    if (!payload) {
      res.status(401).end();
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: connected\ndata: ${JSON.stringify({ uid: payload.uid })}\n\n`);

    if (!sseClients.has(payload.uid)) {
      sseClients.set(payload.uid, new Set());
    }
    sseClients.get(payload.uid)!.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25_000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.get(payload.uid)?.delete(res);
    });
  });

  // Notifications
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40')
      .all(req.authUser!.id) as Record<string, unknown>[];
    res.json({
      notifications: rows.map((r) => ({
        id: String(r.id),
        user_id: String(r.user_id),
        type: String(r.type),
        title: String(r.title),
        body: String(r.body),
        link_tab: String(r.link_tab || ''),
        is_read: Boolean(r.is_read),
        created_at: String(r.created_at),
      })),
    });
  });

  app.patch('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.authUser!.id);
    res.json({ ok: true });
  });

  app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
      String(req.params.id),
      req.authUser!.id
    );
    res.json({ ok: true });
  });

  // Admin Dashboard Routes
  app.get('/api/admin/overview', requireRole('admin'), (_req, res) => {
    const usersRows = db
      .prepare("SELECT * FROM users WHERE role != 'admin' ORDER BY created_at DESC")
      .all() as Record<string, unknown>[];
    const jobsRows = db.prepare('SELECT * FROM jobs ORDER BY created_at DESC').all() as Record<string, unknown>[];
    const appCount = (db.prepare('SELECT COUNT(*) as c FROM applications').get() as { c: number }).c;
    const consCount = (db.prepare('SELECT COUNT(*) as c FROM consultations').get() as { c: number }).c;

    const users = usersRows.map(serializeUser);
    const jobs = jobsRows.map((r) => serializeJob(r));
    const verifications = users.filter((u) => u.verification_status === 'pending');

    res.json({
      stats: {
        total_users: users.length,
        job_seekers: users.filter((u) => u.role === 'job_seeker').length,
        experts: users.filter((u) => u.role === 'expert').length,
        employers: users.filter((u) => u.role === 'employer').length,
        active_jobs: jobs.filter((j) => j.status === 'active').length,
        pending_jobs: jobs.filter((j) => j.status === 'pending').length,
        applications: appCount,
        consultations: consCount,
        pending_verifications: verifications.length,
      },
      users,
      jobs,
      verifications,
    });
  });

  app.patch('/api/admin/verifications/:userId', requireRole('admin'), (req, res) => {
    const uid = String(req.params.userId);
    const { decision } = req.body ?? {};
    if (decision !== 'approved' && decision !== 'rejected') {
      res.status(400).json({ error: 'القرار غير صالح.' });
      return;
    }
    const verifiedFlag = decision === 'approved' ? 1 : 0;
    db.prepare('UPDATE users SET verified = ?, verification_status = ? WHERE id = ?').run(
      verifiedFlag,
      decision,
      uid
    );
    createNotification(
      uid,
      'verification',
      decision === 'approved' ? 'تم توثيق حسابك بنجاح' : 'تحديث بخصوص طلب التوثيق',
      decision === 'approved'
        ? 'حصل حسابك الآن على شارة التوثيق الرسمية في منصة درب.'
        : 'يرجى تحديث بيانات التوثيق وإعادة إرسال الطلب للمراجعة.',
      'profile'
    );
    res.json({ ok: true });
  });

  app.patch('/api/admin/users/:userId', requireRole('admin'), (req, res) => {
    const uid = String(req.params.userId);
    const { is_suspended, verified } = req.body ?? {};
    if (typeof is_suspended === 'boolean') {
      db.prepare('UPDATE users SET is_suspended = ? WHERE id = ?').run(is_suspended ? 1 : 0, uid);
    }
    if (typeof verified === 'boolean') {
      db.prepare('UPDATE users SET verified = ?, verification_status = ? WHERE id = ?').run(
        verified ? 1 : 0,
        verified ? 'approved' : 'none',
        uid
      );
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/jobs/:jobId', requireRole('admin'), (req, res) => {
    const jobId = String(req.params.jobId);
    const { status } = req.body ?? {};
    if (!['active', 'pending', 'closed'].includes(String(status))) {
      res.status(400).json({ error: 'الحالة غير صالحة.' });
      return;
    }
    const job = db.prepare('SELECT employer_id, title FROM jobs WHERE id = ?').get(jobId) as
      | { employer_id: string; title: string }
      | undefined;
    if (!job) {
      res.status(404).json({ error: 'الوظيفة غير موجودة.' });
      return;
    }
    db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(String(status), jobId);
    if (status === 'active') {
      createNotification(
        job.employer_id,
        'job',
        'تمت الموافقة على نشر الوظيفة',
        `أصبحت وظيفة "${job.title}" ظاهرة الآن للباحثين عن عمل في منصة درب.`,
        'employer'
      );
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/jobs/:jobId', requireRole('admin'), (req, res) => {
    db.prepare('DELETE FROM jobs WHERE id = ?').run(String(req.params.jobId));
    res.json({ ok: true });
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DARB server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DARB server:', err);
  process.exit(1);
});
