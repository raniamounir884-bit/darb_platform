export type UserRole = 'job_seeker' | 'expert' | 'employer' | 'admin';

export type VerificationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type WorkType = 'دوام كامل' | 'دوام جزئي' | 'عن بُعد' | 'تدريب';

export type ApplicationStatus = 'pending' | 'shortlisted' | 'accepted' | 'rejected';

export type ConsultationStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  summary: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  year: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  governorate: string;
  phone: string;
  title: string;
  bio: string;
  avatar_url: string;
  skills: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
  cv_file_id: string;
  cv_filename: string;
  company_name: string;
  company_sector: string;
  consultation_fee_iqd: number;
  specialty: string;
  years_experience: number;
  rating: number;
  verified: boolean;
  verification_status: VerificationStatus;
  verification_note: string;
  is_suspended: boolean;
  created_at: string;
}

export interface JobListing {
  id: string;
  employer_id: string;
  title: string;
  company_name: string;
  company_verified?: boolean;
  governorate: string;
  work_type: WorkType;
  category: string;
  salary_min_iqd: number;
  salary_max_iqd: number;
  description: string;
  requirements: string[];
  benefits: string[];
  status: 'active' | 'pending' | 'closed';
  created_at: string;
  is_saved?: boolean;
  has_applied?: boolean;
  applicants_count?: number;
}

export interface JobApplication {
  id: string;
  job_id: string;
  job_title?: string;
  company_name?: string;
  governorate?: string;
  salary_min_iqd?: number;
  salary_max_iqd?: number;
  applicant_id: string;
  applicant_name?: string;
  applicant_title?: string;
  applicant_email?: string;
  applicant_governorate?: string;
  applicant_skills?: string[];
  cover_note: string;
  cv_file_id: string;
  cv_filename: string;
  status: ApplicationStatus;
  created_at: string;
}

export interface Consultation {
  id: string;
  seeker_id: string;
  expert_id: string;
  seeker_name?: string;
  seeker_title?: string;
  expert_name?: string;
  expert_title?: string;
  expert_avatar?: string;
  topic: string;
  scheduled_date: string;
  scheduled_time: string;
  notes: string;
  fee_iqd: number;
  status: ConsultationStatus;
  created_at: string;
}

export interface MessageThread {
  partner_id: string;
  partner_name: string;
  partner_role: UserRole;
  partner_title: string;
  partner_avatar: string;
  partner_verified: boolean;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  link_tab: string;
  is_read: boolean;
  created_at: string;
}

export interface AdminOverview {
  stats: {
    total_users: number;
    job_seekers: number;
    experts: number;
    employers: number;
    active_jobs: number;
    pending_jobs: number;
    applications: number;
    consultations: number;
    pending_verifications: number;
  };
  users: UserProfile[];
  jobs: JobListing[];
  verifications: UserProfile[];
}

export const IRAQI_GOVERNORATES = [
  'بغداد',
  'البصرة',
  'أربيل',
  'الموصل',
  'النجف',
  'كربلاء',
  'السليمانية',
  'كركوك',
  'بابل',
  'الأنبار',
  'ذي قار',
  'ديالى',
] as const;

export const JOB_CATEGORIES = [
  'تقنية المعلومات والبرمجة',
  'الهندسة والطاقة',
  'المالية والمصارف',
  'التسويق والمبيعات',
  'الموارد البشرية والإدارة',
  'التصميم والإبداع',
  'الصحة والطب',
  'اللوجستيات وسلاسل الإمداد',
] as const;

export const WORK_TYPES: WorkType[] = [
  'دوام كامل',
  'دوام جزئي',
  'عن بُعد',
  'تدريب',
];
