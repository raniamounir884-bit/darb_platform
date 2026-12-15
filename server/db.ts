import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const db = new DatabaseSync(path.join(DATA_DIR, 'darb.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('job_seeker','expert','employer','admin')),
      governorate TEXT NOT NULL DEFAULT 'بغداد',
      phone TEXT DEFAULT '',
      title TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      skills_json TEXT DEFAULT '[]',
      experience_json TEXT DEFAULT '[]',
      education_json TEXT DEFAULT '[]',
      cv_file_id TEXT DEFAULT '',
      cv_filename TEXT DEFAULT '',
      company_name TEXT DEFAULT '',
      company_sector TEXT DEFAULT '',
      consultation_fee_iqd INTEGER DEFAULT 0,
      specialty TEXT DEFAULT '',
      years_experience INTEGER DEFAULT 0,
      rating REAL DEFAULT 4.9,
      verified INTEGER DEFAULT 0,
      verification_status TEXT DEFAULT 'none',
      verification_note TEXT DEFAULT '',
      is_suspended INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      employer_id TEXT NOT NULL,
      title TEXT NOT NULL,
      company_name TEXT NOT NULL,
      governorate TEXT NOT NULL,
      work_type TEXT NOT NULL,
      category TEXT NOT NULL,
      salary_min_iqd INTEGER NOT NULL,
      salary_max_iqd INTEGER NOT NULL,
      description TEXT NOT NULL,
      requirements_json TEXT DEFAULT '[]',
      benefits_json TEXT DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','pending','closed')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (employer_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS saved_jobs (
      user_id TEXT NOT NULL,
      job_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, job_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      applicant_id TEXT NOT NULL,
      cover_note TEXT DEFAULT '',
      cv_file_id TEXT DEFAULT '',
      cv_filename TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','shortlisted','accepted','rejected')),
      created_at TEXT NOT NULL,
      UNIQUE(job_id, applicant_id),
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      FOREIGN KEY (applicant_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS consultations (
      id TEXT PRIMARY KEY,
      seeker_id TEXT NOT NULL,
      expert_id TEXT NOT NULL,
      topic TEXT NOT NULL,
      scheduled_date TEXT NOT NULL,
      scheduled_time TEXT NOT NULL,
      notes TEXT DEFAULT '',
      fee_iqd INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','completed','cancelled')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (seeker_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (expert_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      sender_id TEXT NOT NULL,
      receiver_id TEXT NOT NULL,
      content TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link_tab TEXT DEFAULT '',
      is_read INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      stored_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  seedInitialData();
}

function seedInitialData(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (row.count > 0) return;

  const now = Date.now();
  const iso = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();

  // Demo non-admin showcase password hash (used for standard demo users)
  const demoPassHash = hashPassword('DarbDemo2026!');

  const insertUser = db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, role, governorate, phone, title, bio, avatar_url,
      skills_json, experience_json, education_json, cv_file_id, cv_filename,
      company_name, company_sector, consultation_fee_iqd, specialty, years_experience,
      rating, verified, verification_status, verification_note, is_suspended, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // 1. Demo Job Seeker
  insertUser.run(
    'usr_seeker_ahmed',
    'أحمد البياتي',
    'ahmed.bayati@darb.iq',
    demoPassHash,
    'job_seeker',
    'بغداد',
    '07701234567',
    'مطور تطبيقات الهاتف والويب (React Native & TypeScript)',
    'مطور برمجيات عراقي بخبرة 4 سنوات في بناء تطبيقات الموبايل والمنصات التجارية الداعمة للغة العربية والـ RTL وربط أنظمة الدفع الإلكتروني في العراق.',
    '',
    JSON.stringify(['React Native', 'Expo', 'TypeScript', 'Supabase', 'Node.js', 'تصميم RTL']),
    JSON.stringify([
      {
        id: 'exp1',
        role: 'مطور تطبيقات موبايل',
        company: 'شركة الرافدين للبرمجيات',
        period: '2023 - الحالي',
        summary: 'تطوير تطبيقات التجارة الإلكترونية والتوصيل في بغداد وأربيل باستخدام React Native وExpo.',
      },
      {
        id: 'exp2',
        role: 'مطور واجهات أمامية',
        company: 'استوديو سومر الرقمي',
        period: '2021 - 2023',
        summary: 'بناء لوحات تحكم تفاعلية باللغة العربية مع تحسين الأداء وسرعة الاستجابة.',
      },
    ]),
    JSON.stringify([
      {
        id: 'edu1',
        degree: 'بكالوريوس علوم الحاسوب',
        institution: 'جامعة بغداد',
        year: '2021',
      },
    ]),
    '',
    '',
    '',
    '',
    0,
    '',
    4,
    5.0,
    1,
    'approved',
    '',
    0,
    iso(4320)
  );

  // 2. Demo Experts (using generated portraits)
  insertUser.run(
    'usr_expert_zaid',
    'م. زيد العبيدي',
    'zaid.obaidi@darb.iq',
    demoPassHash,
    'expert',
    'بغداد',
    '07712223344',
    'مهندس برمجيات رئيسي ومستشار مسار تقني',
    'أساعد المطورين والخريجين العراقيين في التحضير لمقابلات العمل التقنية، بناء مشاريع حقيقية، ومراجعة هيكلة التطبيقات والأنظمة السحابية.',
    '/src/assets/images/expert_avatar_1_1797349526164.jpg',
    JSON.stringify(['هندسة البرمجيات', 'مقابلات تقنية', 'React Native', 'الأنظمة السحابية']),
    JSON.stringify([]),
    JSON.stringify([]),
    '',
    '',
    '',
    '',
    50000,
    'تقنية المعلومات والبرمجة',
    11,
    4.9,
    1,
    'approved',
    '',
    0,
    iso(10000)
  );

  insertUser.run(
    'usr_expert_noor',
    'أ. نور الهدى الجبوري',
    'noor.jubouri@darb.iq',
    demoPassHash,
    'expert',
    'بغداد',
    '07805554433',
    'مديرة موارد بشرية ومستشارة إعداد السيرة الذاتية',
    'خبيرة استقطاب المواهب في كبرى الشركات العراقية والإقليمية. أقدم جلسات عملية لصياغة السيرة الذاتية، التفاوض على الرواتب بالدينار والدولار، واجتياز مقابلات التوظيف.',
    '/src/assets/images/expert_avatar_2_1797349524927.jpg',
    JSON.stringify(['كتابة السيرة الذاتية', 'المقابلات الوظيفية', 'التفاوض على الراتب', 'الموارد البشرية']),
    JSON.stringify([]),
    JSON.stringify([]),
    '',
    '',
    '',
    '',
    35000,
    'الموارد البشرية والإدارة',
    9,
    5.0,
    1,
    'approved',
    '',
    0,
    iso(9500)
  );

  insertUser.run(
    'usr_expert_haider',
    'د. حيدر الكاظمي',
    'haider.kadhemi@darb.iq',
    demoPassHash,
    'expert',
    'البصرة',
    '07819998877',
    'مستشار مشاريع الطاقة والنفط وإدارة المشاريع PMP',
    'أكثر من 15 عاماً في إدارة المشاريع الهندسية والنفطية في البصرة والجنوب. أرشد المهندسين الجدد للحصول على شهادات PMP وHSE والاندماج في الشركات العالمية العاملة في العراق.',
    '/src/assets/images/expert_avatar_3_1797349526483.jpg',
    JSON.stringify(['إدارة المشاريع PMP', 'هندسة النفط والطاقة', 'السلامة المهنية HSE', 'العقود الهندسية']),
    JSON.stringify([]),
    JSON.stringify([]),
    '',
    '',
    '',
    '',
    75000,
    'الهندسة والطاقة',
    15,
    4.8,
    1,
    'approved',
    '',
    0,
    iso(9000)
  );

  insertUser.run(
    'usr_expert_maryam',
    'أ. مريم الخالدي',
    'maryam.khalidi@darb.iq',
    demoPassHash,
    'expert',
    'أربيل',
    '07503332211',
    'مستشارة التمويل والتقنية المالية والتحليل المالي',
    'مستشارة مالية ومصرفية متخصصة في التمويل المؤسسي وتطوير الكفاءات المصرفية في بغداد وأربيل، مع توجيه مهني للراغبين بالعمل في القطاع المصرفي وشركات الدفع الإلكتروني.',
    '/src/assets/images/expert_avatar_4_1797349525718.jpg',
    JSON.stringify(['التحليل المالي', 'القطاع المصرفي', 'التقنية المالية FinTech', 'المحاسبة الدولية']),
    JSON.stringify([]),
    JSON.stringify([]),
    '',
    '',
    '',
    '',
    60000,
    'المالية والمصارف',
    10,
    4.9,
    0,
    'pending',
    'طلب توثيق حساب الخبرة المهنية والشهادات المعتمدة في التحليل المالي (CFA).',
    0,
    iso(8000)
  );

  // 3. Demo Employers
  insertUser.run(
    'usr_emp_dijlah',
    'سارة الطائي',
    'hr@dijlah.iq',
    demoPassHash,
    'employer',
    'بغداد',
    '07724445566',
    'مسؤولة التوظيف',
    'نبني منتجات رقمية تخدم ملايين المستخدمين في العراق في مجالات الدفع والتجارة والخدمات اللوجستية.',
    '',
    JSON.stringify(['توظيف تقني', 'بيئة عمل حديثة', 'التطوير المستمر']),
    JSON.stringify([]),
    JSON.stringify([]),
    '',
    '',
    'شركة دجلة للحلول الرقمية',
    'تقنية المعلومات والبرمجة',
    0,
    '',
    7,
    4.8,
    1,
    'approved',
    '',
    0,
    iso(12000)
  );

  insertUser.run(
    'usr_emp_babylon',
    'كرار الموسوي',
    'careers@babylon-energy.iq',
    demoPassHash,
    'employer',
    'البصرة',
    '07801112233',
    'مدير استقطاب الكفاءات الهندسية',
    'شركة عراقية رائدة في الخدمات الهندسية، صيانة حقول الطاقة، والبنى التحتية الصناعية في البصرة وذي قار.',
    '',
    JSON.stringify(['الطاقة', 'الهندسة الميكانيكية', 'السلامة المهنية']),
    JSON.stringify([]),
    JSON.stringify([]),
    '',
    '',
    'مجموعة بابل للطاقة والهندسة',
    'الهندسة والطاقة',
    0,
    '',
    12,
    4.7,
    1,
    'approved',
    '',
    0,
    iso(11000)
  );

  insertUser.run(
    'usr_emp_erbilcloud',
    'ديلان بارزاني',
    'talent@erbilcloud.iq',
    demoPassHash,
    'employer',
    'أربيل',
    '07517778899',
    'مؤسس شريك',
    'شركة ناشئة متخصصة في الحلول السحابية وأتمتة الأعمال للشركات المتوسطة في إقليم كردستان والعراق.',
    '',
    JSON.stringify(['الحوسبة السحابية', 'الأمن السيبراني', 'تطوير الأنظمة']),
    JSON.stringify([]),
    JSON.stringify([]),
    '',
    '',
    'أربيل كلاود للبرمجيات',
    'تقنية المعلومات والبرمجة',
    0,
    '',
    5,
    4.6,
    0,
    'pending',
    'إجازة تأسيس الشركة المسجلة في دائرة مسجل الشركات في أربيل - طلب توثيق حساب صاحب العمل.',
    0,
    iso(3000)
  );

  // Seed Jobs
  const insertJob = db.prepare(`
    INSERT INTO jobs (
      id, employer_id, title, company_name, governorate, work_type, category,
      salary_min_iqd, salary_max_iqd, description, requirements_json, benefits_json, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const jobsSeed = [
    {
      id: 'job_rn_dijlah',
      employer_id: 'usr_emp_dijlah',
      title: 'مطور تطبيقات موبايل React Native (أولوية للمحترفين)',
      company_name: 'شركة دجلة للحلول الرقمية',
      governorate: 'بغداد',
      work_type: 'دوام كامل',
      category: 'تقنية المعلومات والبرمجة',
      salary_min_iqd: 1800000,
      salary_max_iqd: 2600000,
      description:
        'نبحث عن مطور تطبيقات موبايل متمكن لبناء وتطوير تطبيقاتنا المالية والخدمية على نظامي Android وiOS باستخدام React Native وExpo مع دعم متكامل للغة العربية واتجاه RTL.',
      requirements: [
        'خبرة لا تقل عن سنتين في React Native وTypeScript',
        'معرفة ممتازة بواجهات RTL وتجربة المستخدم العربية',
        'خبرة في التعامل مع REST APIs وSupabase أو PostgreSQL',
        'القدرة على تحسين أداء التطبيقات وحل المشكلات التقنية',
      ],
      benefits: [
        'راتب مجزٍ بالدينار العراقي مع مراجعة سنوية',
        'تأمين صحي شامل للموظف وعائلته',
        'مرونة في العمل الهجين يومين بالشهر',
        'ميزانية سنوية للتدريب والشهادات المهنية',
      ],
      status: 'active',
      created_at: iso(180),
    },
    {
      id: 'job_uiux_dijlah',
      employer_id: 'usr_emp_dijlah',
      title: 'مصمم واجهات وتجربة مستخدم UI/UX',
      company_name: 'شركة دجلة للحلول الرقمية',
      governorate: 'بغداد',
      work_type: 'عن بُعد',
      category: 'التصميم والإبداع',
      salary_min_iqd: 1300000,
      salary_max_iqd: 1900000,
      description:
        'تصميم رحلات مستخدم سلسة لتطبيقات الموبايل ولوحات التحكم باللغة العربية، وبناء نظام تصميم موحد (Design System) يخدم فرق التطوير.',
      requirements: [
        'إتقان Figma وبناء أنظمة التصميم للموبايل',
        'معرض أعمال (Portfolio) يظهر مشاريع حقيقية باللغة العربية',
        'فهم عميق لقواعد سهولة الوصول والتباين البصري',
      ],
      benefits: [
        'عمل مرن عن بُعد من أي محافظة عراقية',
        'بيئة إبداعية وتعاون مباشر مع فرق المنتج',
        'حوافز ربع سنوية مرتبطة بالإنجاز',
      ],
      status: 'active',
      created_at: iso(420),
    },
    {
      id: 'job_elec_babylon',
      employer_id: 'usr_emp_babylon',
      title: 'مهندس كهرباء وسيطرة صناعية (PLC)',
      company_name: 'مجموعة بابل للطاقة والهندسة',
      governorate: 'البصرة',
      work_type: 'دوام كامل',
      category: 'الهندسة والطاقة',
      salary_min_iqd: 2200000,
      salary_max_iqd: 3100000,
      description:
        'الإشراف على أنظمة السيطرة الكهربائية والأتمتة الصناعية في مواقع العمل التابعة للمجموعة في محافظة البصرة، وضمان الامتثال لمعايير السلامة المهنية.',
      requirements: [
        'بكالوريوس هندسة كهرباء أو سيطرة ونظم',
        'خبرة عملية 3 سنوات في منظومات SCADA وPLC',
        'إجادة اللغة الإنجليزية التقنية وقراءة المخططات الهندسية',
      ],
      benefits: [
        'نقل ومبيت مؤمن في مواقع العمل',
        'بدل خطورة ومكافآت مشاريع',
        'تطوير وظيفي وشهادات سلامة دولية',
      ],
      status: 'active',
      created_at: iso(720),
    },
    {
      id: 'job_hse_babylon',
      employer_id: 'usr_emp_babylon',
      title: 'مشرف سلامة مهنية وبيئة (HSE Officer)',
      company_name: 'مجموعة بابل للطاقة والهندسة',
      governorate: 'ذي قار',
      work_type: 'دوام كامل',
      category: 'الهندسة والطاقة',
      salary_min_iqd: 1400000,
      salary_max_iqd: 1850000,
      description:
        'تنفيذ خطط السلامة والصحة المهنية في المشاريع الهندسية، إجراء الفحوصات الدورية، وتدريب الكوادر الميدانية على إجراءات الوقاية.',
      requirements: [
        'شهادة NEBOSH IGC أو OSHA سارية المفعول',
        'خبرة ميدانية لا تقل عن سنتين في مشاريع الطاقة أو البناء',
        'مهارات تواصل وكتابة تقارير يومية واضحة',
      ],
      benefits: [
        'تأمين صحي وتغطية إصابات العمل',
        'إجازات دورية مدفوعة الأجر',
        'علاوات سنوية منتظمة',
      ],
      status: 'active',
      created_at: iso(1100),
    },
    {
      id: 'job_fin_dijlah',
      employer_id: 'usr_emp_dijlah',
      title: 'محاسب مالي ومطابقة عمليات الدفع الإلكتروني',
      company_name: 'شركة دجلة للحلول الرقمية',
      governorate: 'بغداد',
      work_type: 'دوام كامل',
      category: 'المالية والمصارف',
      salary_min_iqd: 1100000,
      salary_max_iqd: 1550000,
      description:
        'إدارة المطابقات المالية اليومية للتدفقات النقدية بالدينار العراقي، إعداد التقارير الشهرية، والتنسيق مع المصارف المحلية والمدققين.',
      requirements: [
        'بكالوريوس محاسبة أو علوم مالية ومصرفية',
        'خبرة سنتين في المحاسبة الإلكترونية وإكسل المتقدم',
        'دقة عالية والالتزام بمعايير التدقيق الداخلي',
      ],
      benefits: [
        'بيئة عمل مصرفية وتقنية حديثة في المنصور',
        'تأمين صحي ومكافآت أداء',
      ],
      status: 'active',
      created_at: iso(1500),
    },
    {
      id: 'job_mkt_erbil',
      employer_id: 'usr_emp_erbilcloud',
      title: 'أخصائي تسويق رقمي وإدارة حملات B2B',
      company_name: 'أربيل كلاود للبرمجيات',
      governorate: 'أربيل',
      work_type: 'دوام جزئي',
      category: 'التسويق والمبيعات',
      salary_min_iqd: 850000,
      salary_max_iqd: 1200000,
      description:
        'تخطيط وتنفيذ حملات النمو الرقمي واستقطاب الشركات العراقية لاستخدام حلول الأتمتة السحابية، مع متابعة مؤشرات الأداء.',
      requirements: [
        'خبرة في إعلانات Meta وLinkedIn وتحليل البيانات',
        'مهارة كتابة محتوى تسويقي احترافي باللغة العربية',
        'يفضل إجادة اللغة الإنجليزية أو الكردية كمهارة إضافية',
      ],
      benefits: [
        'ساعات عمل مرنة تناسب التطوير المهني',
        'عمولات إضافية على العقود الجديدة',
      ],
      status: 'active',
      created_at: iso(1900),
    },
    {
      id: 'job_intern_dijlah',
      employer_id: 'usr_emp_dijlah',
      title: 'برنامج تدريب مدفوع الأجر — تطوير الواجهات الخلفية Node.js',
      company_name: 'شركة دجلة للحلول الرقمية',
      governorate: 'الموصل',
      work_type: 'تدريب',
      category: 'تقنية المعلومات والبرمجة',
      salary_min_iqd: 500000,
      salary_max_iqd: 650000,
      description:
        'فرصة تدريبية عملية لمدة 3 أشهر لخريجي وطلبة المرحلة الأخيرة في علوم الحاسوب وهندسة البرمجيات من الموصل وكافة المحافظات، مع فرصة تثبيت وظيفي بعد التدريب.',
      requirements: [
        'معرفة أساسيات JavaScript أو TypeScript وقواعد البيانات SQL',
        'شغف بالتعلم والعمل ضمن فريق هندسي متعاون',
        'الالتزام 25 ساعة أسبوعياً عن بُعد',
      ],
      benefits: [
        'مكافأة تدريب شهرية بالدينار العراقي',
        'إشراف مباشر من مهندسين خبراء',
        'أولوية التوظيف الدائم عند التميز',
      ],
      status: 'active',
      created_at: iso(2400),
    },
    {
      id: 'job_hr_babylon',
      employer_id: 'usr_emp_babylon',
      title: 'منسق موارد بشرية واستقطاب مواهب',
      company_name: 'مجموعة بابل للطاقة والهندسة',
      governorate: 'النجف',
      work_type: 'دوام كامل',
      category: 'الموارد البشرية والإدارة',
      salary_min_iqd: 1000000,
      salary_max_iqd: 1400000,
      description:
        'تنظيم عمليات التوظيف في مشاريع الفرات الأوسط، فرز السير الذاتية، جدولة المقابلات، وإدارة ملفات الموظفين والعقود وفق قانون العمل العراقي.',
      requirements: [
        'خبرة 1-3 سنوات في الموارد البشرية أو الإدارة',
        'معرفة بقانون العمل والضمان الاجتماعي العراقي',
        'تنظيم عالٍ وإتقان حزمة أوفيس',
      ],
      benefits: [
        'استقرار وظيفي في مجموعة هندسية كبرى',
        'تأمين صحي وإجازات سنوية',
      ],
      status: 'pending',
      created_at: iso(250),
    },
  ];

  for (const job of jobsSeed) {
    insertJob.run(
      job.id,
      job.employer_id,
      job.title,
      job.company_name,
      job.governorate,
      job.work_type,
      job.category,
      job.salary_min_iqd,
      job.salary_max_iqd,
      job.description,
      JSON.stringify(job.requirements),
      JSON.stringify(job.benefits),
      job.status,
      job.created_at
    );
  }

  // Seed a saved job, an application, a consultation, messages, and notifications for the demo seeker
  db.prepare('INSERT INTO saved_jobs (user_id, job_id, created_at) VALUES (?, ?, ?)').run(
    'usr_seeker_ahmed',
    'job_uiux_dijlah',
    iso(120)
  );

  db.prepare(
    `INSERT INTO applications (id, job_id, applicant_id, cover_note, cv_file_id, cv_filename, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'app_seed_1',
    'job_rn_dijlah',
    'usr_seeker_ahmed',
    'مرحباً فريق دجلة، لدي خبرة 4 سنوات في تطوير تطبيقات React Native وExpo باللغة العربية والـ RTL وأتشرف بالانضمام إليكم.',
    '',
    'Ahmed_AlBayati_CV.pdf',
    'shortlisted',
    iso(90)
  );

  db.prepare(
    `INSERT INTO consultations (id, seeker_id, expert_id, topic, scheduled_date, scheduled_time, notes, fee_iqd, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'cons_seed_1',
    'usr_seeker_ahmed',
    'usr_expert_zaid',
    'مراجعة السيرة الذاتية والتحضير لمقابلة React Native',
    '2026-12-20',
    '19:00',
    'أرغب في تقييم ملف أعمالي ومناقشة أسئلة هيكلة الأداء في تطبيقات الموبايل.',
    50000,
    'confirmed',
    iso(160)
  );

  const insertMsg = db.prepare(
    'INSERT INTO messages (id, sender_id, receiver_id, content, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertMsg.run(
    'msg_seed_1',
    'usr_emp_dijlah',
    'usr_seeker_ahmed',
    'مرحباً أحمد، اطلعنا على طلبك لوظيفة مطور تطبيقات موبايل React Native وتم ترشيحك للمرحلة الأولى من المقابلات. هل يناسبك التواصل هذا الأسبوع؟',
    0,
    iso(60)
  );
  insertMsg.run(
    'msg_seed_2',
    'usr_expert_zaid',
    'usr_seeker_ahmed',
    'أهلاً أحمد! تم تأكيد جلسة الاستشارة المهنية ليوم 20 ديسمبر الساعة 7 مساءً. يرجى تجهيز رابط مشاريعك لمراجعتها سوياً.',
    1,
    iso(140)
  );
  insertMsg.run(
    'msg_seed_3',
    'usr_seeker_ahmed',
    'usr_expert_zaid',
    'شكراً جزيلاً أستاذ زيد، سأجهز كافة التفاصيل قبل الموعد.',
    1,
    iso(130)
  );

  const insertNotif = db.prepare(
    'INSERT INTO notifications (id, user_id, type, title, body, link_tab, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertNotif.run(
    'notif_seed_1',
    'usr_seeker_ahmed',
    'application',
    'تحديث على طلب التوظيف',
    'تم إدراجك في القائمة المختصرة لوظيفة مطور تطبيقات موبايل React Native في شركة دجلة.',
    'jobs',
    0,
    iso(65)
  );
  insertNotif.run(
    'notif_seed_2',
    'usr_seeker_ahmed',
    'consultation',
    'تم تأكيد جلستك الاستشارية',
    'أكد م. زيد العبيدي موعد الاستشارة يوم 2026-12-20 الساعة 19:00.',
    'experts',
    0,
    iso(145)
  );
  insertNotif.run(
    'notif_seed_3',
    'usr_emp_dijlah',
    'application',
    'متقدم جديد لوظيفة React Native',
    'تقدم أحمد البياتي لوظيفة مطور تطبيقات موبايل React Native.',
    'employer',
    0,
    iso(90)
  );
}
