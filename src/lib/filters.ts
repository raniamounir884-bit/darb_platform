import type { JobListing, UserProfile } from '../types';

export interface JobFilters {
  q: string;
  governorate: string;
  workType: string;
  category: string;
  minSalary: number;
  savedOnly: boolean;
  savedIds: Set<string>;
  appliedIds: Set<string>;
}

export function filterJobsList(jobs: JobListing[], filters: JobFilters): JobListing[] {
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

export interface ExpertFilters {
  q: string;
  governorate: string;
  specialty: string;
}

export function filterExpertsList(experts: UserProfile[], filters: ExpertFilters): UserProfile[] {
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
