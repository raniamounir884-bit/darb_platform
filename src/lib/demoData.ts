import type {
  AppNotification,
  ApplicationStatus,
  ChatMessage,
  Consultation,
  ConsultationStatus,
  JobApplication,
  JobListing,
  MessageThread,
  UserProfile,
  UserRole,
  WorkType,
} from '../types';

function minutesAgoIso(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

export const DEMO_HIGHLIGHTS = {
  jobsCount: 7,
  expertsCount: 4,
  employersCount: 3,
};

export const DEMO_EXPERTS: UserProfile[] = [
  {
    id: 'usr_expert_noor',
    name: 'أ. نور الهدى الجبوري',
    email: 'noor.jubouri@darb.iq',
    role: 'expert',
    governorate: 'بغداد',
    phone: '07805554433',
    title: 'مديرة موارد بشرية ومستشارة إعداد السيرة الذاتية',
    bio: 'خبيرة استقطاب المواهب في كبرى الشركات العراقية والإقليمية. أقدم جلسات عملية لصياغة السيرة الذاتية، التفاوض على الرواتب بالدينار والدولار، واجتياز مقابلات التوظيف.',
    avatar_url: '/src/assets/images/expert_avatar_2_1797349524927.jpg',
    skills: ['كتابة السيرة الذاتية', 'المقابلات الوظيفية', 'التفاوض على الراتب', 'الموارد البشرية'],
    experience: [],
    education: [],
    cv_file_id: '',
    cv_filename: '',
    company_name: '',
    company_sector: '',
    consultation_fee_iqd: 35000,
    specialty: 'الموارد البشرية والإدارة',
    years_experience: 9,
    rating: 5.0,
    verified: true,
    verification_status: 'approved',
    verification_note: '',
    is_suspended: false,
    created_at: minutesAgoIso(9500),
  },
  {
    id: 'usr_expert_zaid',
    name: 'م. زيد العبيدي',
    email: 'zaid.obaidi@darb.iq',
    role: 'expert',
    governorate: 'بغداد',
    phone: '07712223344',
    title: 'مهندس برمجيات رئيسي ومستشار مسار تقني',
    bio: 'أساعد المطورين والخريجين العراقيين في التحضير لمقابلات العمل التقنية، بناء مشاريع حقيقية، ومراجعة هيكلة التطبيقات والأنظمة السحابية.',
    avatar_url: '/src/assets/images/expert_avatar_1_1797349526164.jpg',
    skills: ['هندسة البرمجيات', 'مقابلات تقنية', 'React Native', 'الأنظمة السحابية'],
    experience: [],
    education: [],
    cv_file_id: '',
    cv_filename: '',
    company_name: '',
    company_sector: '',
    consultation_fee_iqd: 50000,
    specialty: 'تقنية المعلومات والبرمجة',
    years_experience: 11,
    rating: 4.9,
    verified: true,
    verification_status: 'approved',
    verification_note: '',
    is_suspended: false,
    created_at: minutesAgoIso(10000),
  },
  {
    id: 'usr_expert_haider',
    name: 'د. حيدر الكاظمي',
    email: 'haider.kadhemi@darb.iq',
    role: 'expert',
    governorate: 'البصرة',
    phone: '07819998877',
    title: 'مستشار مشاريع الطاقة والنفط وإدارة المشاريع PMP',
    bio: 'أكثر من 15 عاماً في إدارة المشاريع الهندسية والنفطية في البصرة والجنوب. أرشد المهندسين الجدد للحصول على شهادات PMP وHSE والاندماج في الشركات العالمية العاملة في العراق.',
    avatar_url: '/src/assets/images/expert_avatar_3_1797349526483.jpg',
    skills: ['إدارة المشاريع PMP', 'هندسة النفط والطاقة', 'السلامة المهنية HSE', 'العقود الهندسية'],
    experience: [],
    education: [],
    cv_file_id: '',
    cv_filename: '',
    company_name: '',
    company_sector: '',
    consultation_fee_iqd: 75000,
    specialty: 'الهندسة والطاقة',
    years_experience: 15,
    rating: 4.8,
    verified: true,
    verification_status: 'approved',
    verification_note: '',
    is_suspended: false,
    created_at: minutesAgoIso(9000),
  },
  {
    id: 'usr_expert_maryam',
    name: 'أ. مريم الخالدي',
    email: 'maryam.khalidi@darb.iq',
    role: 'expert',
    governorate: 'أربيل',
    phone: '07503332211',
    title: 'مستشارة التمويل والتقنية المالية والتحليل المالي',
    bio: 'مستشارة مالية ومصرفية متخصصة في التمويل المؤسسي وتطوير الكفاءات المصرفية في بغداد وأربيل، مع توجيه مهني للراغبين بالعمل في القطاع المصرفي وشركات الدفع الإلكتروني.',
    avatar_url: '/src/assets/images/expert_avatar_4_1797349525718.jpg',
    skills: ['التحليل المالي', 'القطاع المصرفي', 'التقنية المالية FinTech', 'المحاسبة الدولية'],
    experience: [],
    education: [],
    cv_file_id: '',
    cv_filename: '',
    company_name: '',
    company_sector: '',
    consultation_fee_iqd: 60000,
    specialty: 'المالية والمصارف',
    years_experience: 10,
    rating: 4.9,
    verified: false,
    verification_status: 'pending',
    verification_note: 'طلب توثيق حساب الخبرة المهنية والشهادات المعتمدة في التحليل المالي (CFA).',
    is_suspended: false,
    created_at: minutesAgoIso(8000),
  },
];

export const DEMO_USERS: UserProfile[] = [
  {
    id: 'usr_seeker_ahmed',
    name: 'أحمد كريم الربيعي',
    email: 'ahmed.demo@darb.iq',
    role: 'job_seeker',
    governorate: 'بغداد',
    phone: '07701234567',
    title: 'مطور تطبيقات موبايل وواجهات أمامية',
    bio: 'خريج علوم حاسوب من جامعة بغداد، متخصص في بناء تطبيقات الموبايل والويب باللغة العربية.',
    avatar_url: '',
    skills: ['React Native', 'TypeScript', 'Tailwind CSS', 'تطوير الواجهات'],
    experience: [
      {
        id: 'exp_demo_1',
        role: 'مطور واجهات أمامية',
        company: 'استوديو الرافدين الرقمي',
        period: '2024 - الحالي',
        summary: 'تطوير لوحات تحكم وتطبيقات خدمية متوافقة مع اللغة العربية واتجاه RTL.',
      },
    ],
    education: [
      {
        id: 'edu_demo_1',
        degree: 'بكالوريوس علوم الحاسوب',
        institution: 'جامعة بغداد',
        year: '2023',
      },
    ],
    cv_file_id: 'cv_ahmed_2026',
    cv_filename: 'Ahmed_Kareem_CV_2026.pdf',
    company_name: '',
    company_sector: '',
    consultation_fee_iqd: 0,
    specialty: 'تقنية المعلومات والبرمجة',
    years_experience: 2,
    rating: 4.8,
    verified: true,
    verification_status: 'approved',
    verification_note: '',
    is_suspended: false,
    created_at: minutesAgoIso(12000),
  },
  ...DEMO_EXPERTS,
  {
    id: 'usr_emp_dijlah',
    name: 'شركة دجلة للحلول الرقمية',
    email: 'hr.dijlah@darb.iq',
    role: 'employer',
    governorate: 'بغداد',
    phone: '07801112233',
    title: 'إدارة الموارد البشرية والاستقطاب',
    bio: 'شركة عراقية رائدة في تطوير الحلول المالية والتقنية والتطبيقات المؤسسية في بغداد والمحافظات.',
    avatar_url: '',
    skills: ['استقطاب الكفاءات', 'التقنية المالية', 'تطوير البرمجيات'],
    experience: [],
    education: [],
    cv_file_id: '',
    cv_filename: '',
    company_name: 'شركة دجلة للحلول الرقمية',
    company_sector: 'تقنية المعلومات والبرمجة',
    consultation_fee_iqd: 0,
    specialty: 'تقنية المعلومات والبرمجة',
    years_experience: 8,
    rating: 4.9,
    verified: true,
    verification_status: 'approved',
    verification_note: '',
    is_suspended: false,
    created_at: minutesAgoIso(15000),
  },
  {
    id: 'usr_emp_babylon',
    name: 'مجموعة بابل للطاقة والهندسة',
    email: 'careers@babylon-energy.iq',
    role: 'employer',
    governorate: 'البصرة',
    phone: '07809991122',
    title: 'شؤون الموظفين والمشاريع الهندسية',
    bio: 'مجموعة هندسية متخصصة في مشاريع الطاقة والأتمتة الصناعية والسلامة المهنية في البصرة وذي قار.',
    avatar_url: '',
    skills: ['الطاقة', 'الهندسة الكهربائية', 'السلامة المهنية'],
    experience: [],
    education: [],
    cv_file_id: '',
    cv_filename: '',
    company_name: 'مجموعة بابل للطاقة والهندسة',
    company_sector: 'الهندسة والطاقة',
    consultation_fee_iqd: 0,
    specialty: 'الهندسة والطاقة',
    years_experience: 12,
    rating: 4.8,
    verified: true,
    verification_status: 'approved',
    verification_note: '',
    is_suspended: false,
    created_at: minutesAgoIso(14000),
  },
  {
    id: 'usr_emp_erbilcloud',
    name: 'أربيل كلاود للبرمجيات',
    email: 'jobs@erbilcloud.iq',
    role: 'employer',
    governorate: 'أربيل',
    phone: '07508887766',
    title: 'إدارة النمو والتوظيف',
    bio: 'شركة تقنية متخصصة في الحلول السحابية وأتمتة الأعمال للشركات العراقية.',
    avatar_url: '',
    skills: ['الحوسبة السحابية', 'التسويق الرقمي B2B'],
    experience: [],
    education: [],
    cv_file_id: '',
    cv_filename: '',
    company_name: 'أربيل كلاود للبرمجيات',
    company_sector: 'تقنية المعلومات والبرمجة',
    consultation_fee_iqd: 0,
    specialty: 'تقنية المعلومات والبرمجة',
    years_experience: 5,
    rating: 4.7,
    verified: false,
    verification_status: 'pending',
    verification_note: 'طلب توثيق السجل التجاري لشركة أربيل كلاود للبرمجيات في إقليم كردستان.',
    is_suspended: false,
    created_at: minutesAgoIso(11000),
  },
  {
    id: 'usr_admin_darb',
    name: 'إدارة منصة درب',
    email: 'admin@darb.iq',
    role: 'admin',
    governorate: 'بغداد',
    phone: '07700001111',
    title: 'المشرف العام للمنصة',
    bio: 'إدارة الجودة والتوثيق ومتابعة الوظائف والخبراء في منصة درب.',
    avatar_url: '',
    skills: ['إدارة المنصة', 'التوثيق'],
    experience: [],
    education: [],
    cv_file_id: '',
    cv_filename: '',
    company_name: 'منصة درب العراق',
    company_sector: 'الموارد البشرية والإدارة',
    consultation_fee_iqd: 0,
    specialty: 'الموارد البشرية والإدارة',
    years_experience: 10,
    rating: 5.0,
    verified: true,
    verification_status: 'approved',
    verification_note: '',
    is_suspended: false,
    created_at: minutesAgoIso(20000),
  },
];

export const DEMO_JOBS: JobListing[] = [
  {
    id: 'job_rn_dijlah',
    employer_id: 'usr_emp_dijlah',
    title: 'مطور تطبيقات موبايل React Native (أولوية للمحترفين)',
    company_name: 'شركة دجلة للحلول الرقمية',
    company_verified: true,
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
    created_at: minutesAgoIso(180),
    is_saved: false,
    has_applied: false,
    applicants_count: 1,
  },
  {
    id: 'job_uiux_dijlah',
    employer_id: 'usr_emp_dijlah',
    title: 'مصمم واجهات وتجربة مستخدم UI/UX',
    company_name: 'شركة دجلة للحلول الرقمية',
    company_verified: true,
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
    created_at: minutesAgoIso(420),
    is_saved: false,
    has_applied: false,
    applicants_count: 1,
  },
  {
    id: 'job_elec_babylon',
    employer_id: 'usr_emp_babylon',
    title: 'مهندس كهرباء وسيطرة صناعية (PLC)',
    company_name: 'مجموعة بابل للطاقة والهندسة',
    company_verified: true,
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
    created_at: minutesAgoIso(720),
    is_saved: false,
    has_applied: false,
    applicants_count: 2,
  },
  {
    id: 'job_hse_babylon',
    employer_id: 'usr_emp_babylon',
    title: 'مشرف سلامة مهنية وبيئة (HSE Officer)',
    company_name: 'مجموعة بابل للطاقة والهندسة',
    company_verified: true,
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
    created_at: minutesAgoIso(1100),
    is_saved: false,
    has_applied: false,
    applicants_count: 1,
  },
  {
    id: 'job_fin_dijlah',
    employer_id: 'usr_emp_dijlah',
    title: 'محاسب مالي ومطابقة عمليات الدفع الإلكتروني',
    company_name: 'شركة دجلة للحلول الرقمية',
    company_verified: true,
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
    created_at: minutesAgoIso(1500),
    is_saved: false,
    has_applied: false,
    applicants_count: 3,
  },
  {
    id: 'job_mkt_erbil',
    employer_id: 'usr_emp_erbilcloud',
    title: 'أخصائي تسويق رقمي وإدارة حملات B2B',
    company_name: 'أربيل كلاود للبرمجيات',
    company_verified: false,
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
    created_at: minutesAgoIso(1900),
    is_saved: false,
    has_applied: false,
    applicants_count: 2,
  },
  {
    id: 'job_intern_dijlah',
    employer_id: 'usr_emp_dijlah',
    title: 'برنامج تدريب مدفوع الأجر — تطوير الواجهات الخلفية Node.js',
    company_name: 'شركة دجلة للحلول الرقمية',
    company_verified: true,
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
    created_at: minutesAgoIso(2400),
    is_saved: false,
    has_applied: false,
    applicants_count: 4,
  },
];

export const DEMO_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif_1',
    user_id: 'usr_seeker_ahmed',
    type: 'consultation',
    title: 'تأكيد موعد الاستشارة المهنية',
    body: 'تم تأكيد جلستك مع أ. نور الهدى الجبوري لمراجعة السيرة الذاتية والتحضير للمقابلات.',
    link_tab: 'experts',
    is_read: false,
    created_at: minutesAgoIso(45),
  },
  {
    id: 'notif_2',
    user_id: 'usr_seeker_ahmed',
    type: 'message',
    title: 'رسالة جديدة من م. زيد العبيدي',
    body: 'أهلاً بك في منصة درب، يمكنك مشاركة ملفك أو مشروعك التقني لنراجعه معاً.',
    link_tab: 'messages',
    is_read: false,
    created_at: minutesAgoIso(120),
  },
  {
    id: 'notif_3',
    user_id: 'usr_seeker_ahmed',
    type: 'job',
    title: 'فرص عمل جديدة في بغداد والبصرة',
    body: 'تمت إضافة 7 فرص وظيفية جديدة متوافقة مع تخصصك بالعملة العراقية.',
    link_tab: 'jobs',
    is_read: true,
    created_at: minutesAgoIso(600),
  },
];

// ============================================================================
// In-Memory Mock Store (runs seamlessly when SUPABASE_AUTO_CONNECT_ENABLED = false)
// ============================================================================

let mockUsersStore: UserProfile[] = DEMO_USERS.map((u) => ({ ...u }));
let mockJobsStore: JobListing[] = DEMO_JOBS.map((j) => ({ ...j }));
let mockConsultationsStore: Consultation[] = [
  {
    id: 'mock_cons_1',
    seeker_id: 'usr_seeker_ahmed',
    expert_id: 'usr_expert_noor',
    seeker_name: 'أحمد كريم الربيعي',
    seeker_title: 'مطور تطبيقات موبايل',
    expert_name: 'أ. نور الهدى الجبوري',
    expert_title: 'مديرة موارد بشرية ومستشارة إعداد السيرة الذاتية',
    expert_avatar: '/src/assets/images/expert_avatar_2_1797349524927.jpg',
    topic: 'مراجعة السيرة الذاتية وخطة التقديم للشركات التقنية',
    scheduled_date: '2026-12-22',
    scheduled_time: '18:00',
    notes: 'التركيز على إبراز مشاريع React Native والتجربة العربية.',
    fee_iqd: 0,
    status: 'confirmed',
    created_at: minutesAgoIso(90),
  },
];
let mockApplicationsStore: JobApplication[] = [
  {
    id: 'mock_app_1',
    job_id: 'job_rn_dijlah',
    job_title: 'مطور تطبيقات موبايل React Native (أولوية للمحترفين)',
    company_name: 'شركة دجلة للحلول الرقمية',
    governorate: 'بغداد',
    salary_min_iqd: 1800000,
    salary_max_iqd: 2600000,
    applicant_id: 'usr_seeker_ahmed',
    applicant_name: 'أحمد كريم الربيعي',
    applicant_title: 'مطور تطبيقات موبايل',
    applicant_email: 'ahmed.demo@darb.iq',
    applicant_governorate: 'بغداد',
    applicant_skills: ['React Native', 'TypeScript', 'RTL'],
    cover_note: 'لدي خبرة عملية في بناء تطبيقات الموبايل باللغة العربية وتكامل واجهات البرمجة.',
    cv_file_id: 'cv_ahmed_2026',
    cv_filename: 'Ahmed_Kareem_CV_2026.pdf',
    status: 'shortlisted',
    created_at: minutesAgoIso(300),
  },
  {
    id: 'mock_app_2',
    job_id: 'job_uiux_dijlah',
    job_title: 'مصمم واجهات وتجربة مستخدم UI/UX',
    company_name: 'شركة دجلة للحلول الرقمية',
    governorate: 'بغداد',
    salary_min_iqd: 1300000,
    salary_max_iqd: 1900000,
    applicant_id: 'usr_seeker_sara',
    applicant_name: 'سارة علي الحسيني',
    applicant_title: 'مصممة منتجات رقمية',
    applicant_email: 'sara.husseini@darb.iq',
    applicant_governorate: 'بغداد',
    applicant_skills: ['Figma', 'Design Systems', 'RTL UX'],
    cover_note: 'صممت أكثر من 5 تطبيقات عربية متكاملة على Figma.',
    cv_file_id: 'cv_sara_2026',
    cv_filename: 'Sara_UX_Portfolio.pdf',
    status: 'pending',
    created_at: minutesAgoIso(520),
  },
];
let mockMessagesStore: ChatMessage[] = [
  {
    id: 'mock_msg_1',
    sender_id: 'أ. نور الهدى الجبوري',
    receiver_id: 'زائر منصة درب',
    content: 'مرحباً بك في منصة درب! يمكنك حجز استشارة مجانية لمراجعة سيرتك الذاتية أو طرح أي سؤال مهني هنا.',
    is_read: false,
    created_at: minutesAgoIso(180),
  },
  {
    id: 'mock_msg_2',
    sender_id: 'م. زيد العبيدي',
    receiver_id: 'زائر منصة درب',
    content: 'أهلاً بك، أخبرني عن تخصصك التقني وسأساعدك في رسم خطة عملية لسوق العمل العراقي.',
    is_read: true,
    created_at: minutesAgoIso(95),
  },
  {
    id: 'mock_msg_3',
    sender_id: 'أ. نور الهدى الجبوري',
    receiver_id: 'أحمد كريم الربيعي',
    content: 'أهلاً أحمد، راجعت مسودتك الأولية للسيرة الذاتية وأضفت بعض الملاحظات لمشاريع React Native.',
    is_read: false,
    created_at: minutesAgoIso(65),
  },
  {
    id: 'mock_msg_4',
    sender_id: 'شركة دجلة للحلول الرقمية',
    receiver_id: 'أحمد كريم الربيعي',
    content: 'شكراً لتقديمك على وظيفة مطور React Native، سيتم التواصل معك لتحديد موعد المقابلة الأولية.',
    is_read: false,
    created_at: minutesAgoIso(30),
  },
];

export function getMockUsers(): UserProfile[] {
  return mockUsersStore;
}

export function getMockExperts(): UserProfile[] {
  return mockUsersStore.filter((u) => u.role === 'expert' && !u.is_suspended);
}

export function getMockJobs(includeAllStatuses = false): JobListing[] {
  if (includeAllStatuses) return mockJobsStore;
  return mockJobsStore.filter((j) => j.status === 'active');
}

export function createMockJob(input: {
  employer_id: string;
  title: string;
  company_name: string;
  company_verified: boolean;
  governorate: string;
  work_type: WorkType;
  category: string;
  salary_min_iqd: number;
  salary_max_iqd: number;
  description: string;
  requirements: string[];
  benefits: string[];
  status: 'active' | 'pending';
}): JobListing {
  const newJob: JobListing = {
    id: `mock_job_${Date.now()}`,
    employer_id: input.employer_id,
    title: input.title,
    company_name: input.company_name,
    company_verified: input.company_verified,
    governorate: input.governorate,
    work_type: input.work_type,
    category: input.category,
    salary_min_iqd: input.salary_min_iqd,
    salary_max_iqd: input.salary_max_iqd,
    description: input.description,
    requirements: input.requirements,
    benefits: input.benefits,
    status: input.status,
    created_at: new Date().toISOString(),
    is_saved: false,
    has_applied: false,
    applicants_count: 0,
  };
  mockJobsStore = [newJob, ...mockJobsStore];
  return newJob;
}

export function updateMockJobStatus(jobId: string, status: 'active' | 'pending' | 'closed'): JobListing | null {
  let updated: JobListing | null = null;
  mockJobsStore = mockJobsStore.map((j) => {
    if (j.id !== jobId) return j;
    updated = { ...j, status };
    return updated;
  });
  return updated;
}

export function deleteMockJob(jobId: string): void {
  mockJobsStore = mockJobsStore.filter((j) => j.id !== jobId);
}

export function getMockConsultations(userName?: string): {
  bookings: Consultation[];
  freeUsed: number;
} {
  const cleanName = userName?.trim();
  const list = cleanName
    ? mockConsultationsStore.filter((c) => (c.seeker_name || '').trim() === cleanName)
    : mockConsultationsStore;
  const freeUsed = list.filter((c) => c.status !== 'cancelled' && c.fee_iqd === 0).length;
  return { bookings: list, freeUsed };
}

export function createMockConsultation(input: {
  user_name: string;
  target_title: string;
  booking_type: 'consultation' | 'paid_consultation' | 'course';
  expert_id?: string;
  expert_name?: string;
  seeker_id?: string;
  scheduled_date?: string;
  scheduled_time?: string;
  notes?: string;
  fee_iqd?: number;
}): Consultation {
  const expert = mockUsersStore.find((u) => u.id === input.expert_id || u.name === input.expert_name);
  const created: Consultation = {
    id: `mock_cons_${Date.now()}`,
    seeker_id: input.seeker_id || input.user_name,
    expert_id: input.expert_id || expert?.id || input.target_title,
    seeker_name: input.user_name,
    seeker_title: 'مستخدم منصة درب',
    expert_name: input.expert_name || expert?.name || 'خبير منصة درب',
    expert_title: expert?.title || (input.booking_type === 'course' ? 'كورس تدريبي' : 'جلسة استشارية'),
    expert_avatar: expert?.avatar_url || '',
    topic: input.target_title,
    scheduled_date: input.scheduled_date || '2026-12-22',
    scheduled_time: input.scheduled_time || '18:00',
    notes: input.notes || '',
    fee_iqd: input.fee_iqd ?? 0,
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  mockConsultationsStore = [created, ...mockConsultationsStore];
  return created;
}

export function updateMockConsultationStatus(id: string, status: ConsultationStatus): void {
  mockConsultationsStore = mockConsultationsStore.map((c) => (c.id === id ? { ...c, status } : c));
}

export function getMockJobApplications(applicantName?: string): JobApplication[] {
  if (!applicantName?.trim()) return mockApplicationsStore;
  const clean = applicantName.trim();
  return mockApplicationsStore.filter((a) => (a.applicant_name || '').trim() === clean);
}

export function createMockJobApplication(input: {
  job: JobListing;
  applicant_id: string;
  applicant_name: string;
  applicant_title?: string;
  applicant_email?: string;
  applicant_governorate?: string;
  cover_note: string;
  cv_file_id: string;
  cv_filename: string;
}): JobApplication {
  const app: JobApplication = {
    id: `mock_app_${Date.now()}`,
    job_id: input.job.id,
    job_title: input.job.title,
    company_name: input.job.company_name,
    governorate: input.job.governorate,
    salary_min_iqd: input.job.salary_min_iqd,
    salary_max_iqd: input.job.salary_max_iqd,
    applicant_id: input.applicant_id,
    applicant_name: input.applicant_name,
    applicant_title: input.applicant_title,
    applicant_email: input.applicant_email,
    applicant_governorate: input.applicant_governorate,
    cover_note: input.cover_note,
    cv_file_id: input.cv_file_id,
    cv_filename: input.cv_filename,
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  mockApplicationsStore = [app, ...mockApplicationsStore];
  mockJobsStore = mockJobsStore.map((j) =>
    j.id === input.job.id ? { ...j, applicants_count: (j.applicants_count || 0) + 1 } : j
  );
  return app;
}

export function updateMockApplicationStatus(appId: string, status: ApplicationStatus): void {
  mockApplicationsStore = mockApplicationsStore.map((a) => (a.id === appId ? { ...a, status } : a));
}

export function upsertMockUser(input: {
  id?: string;
  full_name: string;
  email: string;
  role: UserRole;
  specialty?: string;
  governorate?: string;
  phone?: string;
  title?: string;
  bio?: string;
  skills?: string[];
  company_name?: string;
  company_sector?: string;
  consultation_fee_iqd?: number;
  years_experience?: number;
  cv_file_id?: string;
  cv_filename?: string;
  verification_status?: UserProfile['verification_status'];
  verification_note?: string;
}): UserProfile {
  const cleanEmail = input.email.trim().toLowerCase();
  const existing = mockUsersStore.find(
    (u) => (input.id && u.id === input.id) || (cleanEmail && u.email.toLowerCase() === cleanEmail)
  );
  if (existing) {
    const updated: UserProfile = {
      ...existing,
      name: input.full_name.trim() || existing.name,
      role: input.role || existing.role,
      specialty: input.specialty ?? existing.specialty,
      governorate: input.governorate ?? existing.governorate,
      phone: input.phone ?? existing.phone,
      title: input.title ?? existing.title,
      bio: input.bio ?? existing.bio,
      skills: input.skills ?? existing.skills,
      company_name: input.company_name ?? existing.company_name,
      company_sector: input.company_sector ?? existing.company_sector,
      consultation_fee_iqd: input.consultation_fee_iqd ?? existing.consultation_fee_iqd,
      years_experience: input.years_experience ?? existing.years_experience,
      cv_file_id: input.cv_file_id ?? existing.cv_file_id,
      cv_filename: input.cv_filename ?? existing.cv_filename,
      verification_status: input.verification_status ?? existing.verification_status,
      verification_note: input.verification_note ?? existing.verification_note,
    };
    mockUsersStore = mockUsersStore.map((u) => (u.id === existing.id ? updated : u));
    return updated;
  }

  const created: UserProfile = {
    id: input.id || `mock_usr_${Date.now()}`,
    name: input.full_name.trim(),
    email: cleanEmail,
    role: input.role,
    governorate: input.governorate || 'بغداد',
    phone: input.phone || '',
    title: input.title || '',
    bio: input.bio || '',
    avatar_url: '',
    skills: input.skills || [],
    experience: [],
    education: [],
    cv_file_id: input.cv_file_id || '',
    cv_filename: input.cv_filename || '',
    company_name: input.company_name || '',
    company_sector: input.company_sector || '',
    consultation_fee_iqd: input.consultation_fee_iqd ?? 40000,
    specialty: input.specialty || 'تقنية المعلومات والبرمجة',
    years_experience: input.years_experience ?? 0,
    rating: 4.9,
    verified: input.role === 'admin',
    verification_status: input.verification_status || (input.role === 'admin' ? 'approved' : 'none'),
    verification_note: input.verification_note || '',
    is_suspended: false,
    created_at: new Date().toISOString(),
  };
  mockUsersStore = [created, ...mockUsersStore];
  return created;
}

export function updateMockUserAdminFields(
  userId: string,
  updates: Partial<{
    verified: boolean;
    verification_status: UserProfile['verification_status'];
    is_suspended: boolean;
  }>
): void {
  mockUsersStore = mockUsersStore.map((u) => (u.id === userId ? { ...u, ...updates } : u));
}

export function findMockUserByEmail(email: string): UserProfile | null {
  const clean = email.trim().toLowerCase();
  return mockUsersStore.find((u) => u.email.toLowerCase() === clean) || null;
}

export function getMockMessages(): ChatMessage[] {
  return mockMessagesStore;
}

export function getMockThreadsForUser(myAliases: string[]): MessageThread[] {
  const mySet = new Set(myAliases.filter(Boolean).map((s) => s.trim().toLowerCase()));
  const partnersByKey = new Map<string, UserProfile>();
  for (const u of mockUsersStore) {
    partnersByKey.set(u.id.toLowerCase(), u);
    partnersByKey.set(u.name.trim().toLowerCase(), u);
  }

  const threadMap = new Map<string, MessageThread>();
  for (const m of mockMessagesStore) {
    const sLower = m.sender_id.trim().toLowerCase();
    const rLower = m.receiver_id.trim().toLowerCase();
    const iSent = mySet.has(sLower);
    const iReceived = mySet.has(rLower);
    if (!iSent && !iReceived) continue;

    const rawPartnerKey = iSent ? m.receiver_id : m.sender_id;
    const matchedPartner = partnersByKey.get(rawPartnerKey.trim().toLowerCase());
    const canonicalPartnerId = matchedPartner?.id || rawPartnerKey;

    const existing = threadMap.get(canonicalPartnerId);
    const msgTime = new Date(m.created_at).getTime();
    const existingTime = existing ? new Date(existing.last_message_at).getTime() : -1;

    if (!existing || msgTime >= existingTime) {
      threadMap.set(canonicalPartnerId, {
        partner_id: canonicalPartnerId,
        partner_name: matchedPartner?.name || rawPartnerKey,
        partner_role: matchedPartner?.role || 'expert',
        partner_title: matchedPartner?.title || 'عضو في منصة درب',
        partner_avatar: matchedPartner?.avatar_url || '',
        partner_verified: matchedPartner?.verified ?? false,
        last_message: m.content,
        last_message_at: m.created_at,
        unread_count: (existing?.unread_count || 0) + (iReceived && !m.is_read ? 1 : 0),
      });
    }
  }

  return Array.from(threadMap.values()).sort(
    (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
  );
}

export function getMockConversation(myAliases: string[], partnerAliases: string[]): ChatMessage[] {
  const mySet = new Set(myAliases.filter(Boolean).map((s) => s.trim().toLowerCase()));
  const partnerSet = new Set(partnerAliases.filter(Boolean).map((s) => s.trim().toLowerCase()));
  return mockMessagesStore
    .filter((m) => {
      const s = m.sender_id.trim().toLowerCase();
      const r = m.receiver_id.trim().toLowerCase();
      return (mySet.has(s) && partnerSet.has(r)) || (partnerSet.has(s) && mySet.has(r));
    })
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

export function sendMockMessage(input: {
  sender_name: string;
  recipient_name: string;
  body: string;
}): ChatMessage {
  const msg: ChatMessage = {
    id: `mock_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sender_id: input.sender_name.trim(),
    receiver_id: input.recipient_name.trim(),
    content: input.body.trim(),
    is_read: true,
    created_at: new Date().toISOString(),
  };
  mockMessagesStore = [...mockMessagesStore, msg];
  return msg;
}

export interface DemoJobFilters {
  q: string;
  governorate: string;
  workType: string;
  category: string;
  minSalary: number;
  savedOnly: boolean;
  savedIds: Set<string>;
  appliedIds: Set<string>;
}

export function filterDemoJobs(jobs: JobListing[], filters: DemoJobFilters): JobListing[] {
  const q = filters.q.trim().toLowerCase();

  return jobs
    .map((job) => ({
      ...job,
      is_saved: filters.savedIds.has(job.id) || Boolean(job.is_saved),
      has_applied: filters.appliedIds.has(job.id) || Boolean(job.has_applied),
      applicants_count: (job.applicants_count || 0) + (filters.appliedIds.has(job.id) && !job.has_applied ? 1 : 0),
    }))
    .filter((job) => {
      if (q) {
        const haystack = [
          job.title,
          job.company_name,
          job.description,
          job.category,
          job.governorate,
          ...job.requirements,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (filters.governorate !== 'الكل' && job.governorate !== filters.governorate) {
        return false;
      }
      if (filters.workType !== 'الكل' && job.work_type !== filters.workType) {
        return false;
      }
      if (filters.category !== 'الكل' && job.category !== filters.category) {
        return false;
      }
      if (filters.minSalary > 0 && job.salary_max_iqd < filters.minSalary) {
        return false;
      }
      if (filters.savedOnly && !job.is_saved) {
        return false;
      }
      return true;
    });
}

export interface DemoExpertFilters {
  q: string;
  governorate: string;
  specialty: string;
}

export function filterDemoExperts(experts: UserProfile[], filters: DemoExpertFilters): UserProfile[] {
  const q = filters.q.trim().toLowerCase();
  return experts.filter((exp) => {
    if (q) {
      const haystack = [exp.name, exp.title, exp.specialty, exp.bio, exp.governorate, ...exp.skills]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (filters.governorate !== 'الكل' && exp.governorate !== filters.governorate) {
      return false;
    }
    if (filters.specialty !== 'الكل' && exp.specialty !== filters.specialty) {
      return false;
    }
    return true;
  });
}
