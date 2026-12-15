export interface DemoExpert {
  id: string;
  name: string;
  title: string;
  governorate: string;
  specialty: string;
  bio: string;
  skills: string[];
  years_experience: number;
  rating: number;
  verified: boolean;
  consultation_fee_iqd: number;
}

export interface DemoJob {
  id: string;
  employer_id: string;
  title: string;
  company_name: string;
  company_verified: boolean;
  governorate: string;
  work_type: string;
  category: string;
  salary_min_iqd: number;
  salary_max_iqd: number;
  description: string;
  requirements: string[];
  benefits: string[];
  status: 'active';
}

export const DEMO_EXPERTS: DemoExpert[] = [
  {
    id: 'usr_expert_noor',
    name: 'أ. نور الهدى الجبوري',
    title: 'مديرة موارد بشرية ومستشارة إعداد السيرة الذاتية',
    governorate: 'بغداد',
    specialty: 'الموارد البشرية والإدارة',
    bio: 'خبيرة استقطاب المواهب في كبرى الشركات العراقية والإقليمية. أقدم جلسات عملية لصياغة السيرة الذاتية، التفاوض على الرواتب بالدينار والدولار، واجتياز مقابلات التوظيف.',
    skills: ['كتابة السيرة الذاتية', 'المقابلات الوظيفية', 'التفاوض على الراتب', 'الموارد البشرية'],
    years_experience: 9,
    rating: 5.0,
    verified: true,
    consultation_fee_iqd: 35000,
  },
  {
    id: 'usr_expert_zaid',
    name: 'م. زيد العبيدي',
    title: 'مهندس برمجيات رئيسي ومستشار مسار تقني',
    governorate: 'بغداد',
    specialty: 'تقنية المعلومات والبرمجة',
    bio: 'أساعد المطورين والخريجين العراقيين في التحضير لمقابلات العمل التقنية، بناء مشاريع حقيقية، ومراجعة هيكلة التطبيقات والأنظمة السحابية.',
    skills: ['هندسة البرمجيات', 'مقابلات تقنية', 'React Native', 'الأنظمة السحابية'],
    years_experience: 11,
    rating: 4.9,
    verified: true,
    consultation_fee_iqd: 50000,
  },
  {
    id: 'usr_expert_haider',
    name: 'د. حيدر الكاظمي',
    title: 'مستشار مشاريع الطاقة والنفط وإدارة المشاريع PMP',
    governorate: 'البصرة',
    specialty: 'الهندسة والطاقة',
    bio: 'أكثر من 15 عاماً في إدارة المشاريع الهندسية والنفطية في البصرة والجنوب. أرشد المهندسين الجدد للحصول على شهادات PMP وHSE والاندماج في الشركات العالمية العاملة في العراق.',
    skills: ['إدارة المشاريع PMP', 'هندسة النفط والطاقة', 'السلامة المهنية HSE', 'العقود الهندسية'],
    years_experience: 15,
    rating: 4.8,
    verified: true,
    consultation_fee_iqd: 75000,
  },
  {
    id: 'usr_expert_maryam',
    name: 'أ. مريم الخالدي',
    title: 'مستشارة التمويل والتقنية المالية والتحليل المالي',
    governorate: 'أربيل',
    specialty: 'المالية والمصارف',
    bio: 'مستشارة مالية ومصرفية متخصصة في التمويل المؤسسي وتطوير الكفاءات المصرفية في بغداد وأربيل، مع توجيه مهني للراغبين بالعمل في القطاع المصرفي وشركات الدفع الإلكتروني.',
    skills: ['التحليل المالي', 'القطاع المصرفي', 'التقنية المالية FinTech', 'المحاسبة الدولية'],
    years_experience: 10,
    rating: 4.9,
    verified: false,
    consultation_fee_iqd: 60000,
  },
];

export const DEMO_JOBS: DemoJob[] = [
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
    ],
    benefits: [
      'راتب مجزٍ بالدينار العراقي مع مراجعة سنوية',
      'تأمين صحي شامل للموظف وعائلته',
    ],
    status: 'active',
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
      'معرض أعمال يظهر مشاريع حقيقية باللغة العربية',
    ],
    benefits: [
      'عمل مرن عن بُعد من أي محافظة عراقية',
      'حوافز ربع سنوية مرتبطة بالإنجاز',
    ],
    status: 'active',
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
    ],
    benefits: [
      'نقل ومبيت مؤمن في مواقع العمل',
      'بدل خطورة ومكافآت مشاريع',
    ],
    status: 'active',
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
    ],
    benefits: [
      'تأمين صحي وتغطية إصابات العمل',
      'إجازات دورية مدفوعة الأجر',
    ],
    status: 'active',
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
    ],
    benefits: [
      'بيئة عمل مصرفية وتقنية حديثة في المنصور',
      'تأمين صحي ومكافآت أداء',
    ],
    status: 'active',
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
    ],
    benefits: [
      'ساعات عمل مرنة تناسب التطوير المهني',
      'عمولات إضافية على العقود الجديدة',
    ],
    status: 'active',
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
      'الالتزام 25 ساعة أسبوعياً عن بُعد',
    ],
    benefits: [
      'مكافأة تدريب شهرية بالدينار العراقي',
      'أولوية التوظيف الدائم عند التميز',
    ],
    status: 'active',
  },
];

export function filterDemoJobs(jobs: DemoJob[], query: string, governorate: string): DemoJob[] {
  const q = query.trim().toLowerCase();
  return jobs.filter((job) => {
    if (governorate !== 'الكل' && job.governorate !== governorate) return false;
    if (q) {
      const hay = `${job.title} ${job.company_name} ${job.category} ${job.governorate}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function filterDemoExperts(experts: DemoExpert[], query: string, governorate: string): DemoExpert[] {
  const q = query.trim().toLowerCase();
  return experts.filter((exp) => {
    if (governorate !== 'الكل' && exp.governorate !== governorate) return false;
    if (q) {
      const hay = `${exp.name} ${exp.title} ${exp.specialty} ${exp.bio} ${exp.skills.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
