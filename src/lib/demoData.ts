import type { JobListing, UserProfile } from '../types';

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
