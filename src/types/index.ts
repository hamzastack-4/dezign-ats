// HireIQ TypeScript Type Definitions

export type UserRole = 'admin' | 'hr_manager' | 'interviewer' | 'candidate';
export type JobStatus = 'draft' | 'published' | 'paused' | 'closed';
export type ApplicationStage = 'applied' | 'screening' | 'shortlisted' | 'interview' | 'offer' | 'hired' | 'rejected';
export type InterviewType = 'phone_screen' | 'technical' | 'hr_round' | 'final_round';
export type InterviewStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
export type TenantPlan = 'starter' | 'growth' | 'enterprise';

export interface Tenant {
  id: string;
  name: string;
  subdomain: string;
  plan: TenantPlan;
  logo_url?: string;
  primary_color?: string;
  billing_email?: string;
  created_at: string;
}

export interface User {
  id: string;
  tenant_id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar_url?: string;
  last_login?: string;
  created_at: string;
}

export interface Job {
  id: string;
  tenant_id: string;
  title: string;
  description?: string;
  requirements?: string;
  department?: string;
  location?: string;
  job_type: string;
  salary_min?: number;
  salary_max?: number;
  salary_currency?: string;
  status: JobStatus;
  created_by?: string;
  views: number;
  applications_count: number;
  created_at: string;
  updated_at: string;
}

export interface ParsedResumeData {
  skills: string[];
  years_experience: number;
  education: Array<{ degree: string; school: string; year?: number }>;
  experience: Array<{ company: string; title: string; duration: string }>;
  summary?: string;
}

export interface Candidate {
  id: string;
  tenant_id: string;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  linkedin_url?: string;
  resume_url?: string;
  resume_filename?: string;
  parsed_data?: ParsedResumeData | string;
  source?: string;
  created_at: string;
}

export interface Application {
  id: string;
  job_id: string;
  candidate_id: string;
  tenant_id: string;
  stage: ApplicationStage;
  stage_id?: string;
  match_score: number;
  ai_summary?: string;
  ai_strengths?: string | string[];
  ai_gaps?: string | string[];
  ai_parsed: number;
  cover_letter?: string;
  notes?: string;
  applied_at: string;
  updated_at: string;
  // Joined fields
  candidate?: Candidate;
  job?: Job;
}

export interface PipelineStage {
  id: string;
  tenant_id: string;
  job_id?: string;
  name: string;
  order_position: number;
  color: string;
  is_default: number;
}

export interface Interview {
  id: string;
  application_id: string;
  tenant_id: string;
  interviewer_id: string;
  scheduled_at?: string;
  duration_minutes: number;
  type: InterviewType;
  status: InterviewStatus;
  meeting_link?: string;
  location?: string;
  notes?: string;
  created_at: string;
  interviewer?: User;
}

export interface InterviewFeedback {
  id: string;
  interview_id: string;
  interviewer_id: string;
  tenant_id: string;
  rating?: number;
  recommendation?: string;
  technical_skills?: number;
  communication?: number;
  culture_fit?: number;
  notes?: string;
  submitted_at: string;
}

export interface ActivityLog {
  id: string;
  application_id?: string;
  tenant_id: string;
  user_id?: string;
  action: string;
  note?: string;
  created_at: string;
  user?: User;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface KanbanColumn {
  id: string;
  name: string;
  stage: ApplicationStage;
  color: string;
  applications: (Application & { candidate: Candidate })[];
}

export interface AIMatchResult {
  score: number;
  strengths: string[];
  gaps: string[];
  summary: string;
}

export interface DashboardStats {
  total_jobs: number;
  active_jobs: number;
  total_applications: number;
  applications_this_week: number;
  interviews_scheduled: number;
  hired_this_month: number;
  avg_match_score: number;
  time_to_hire_avg: number;
}

// Environment bindings
export type Bindings = {
  DB: D1Database;
  OPENAI_API_KEY: string;
  JWT_SECRET: string;
  R2?: R2Bucket;
};

export type Variables = {
  tenant: Tenant;
  user: User;
  tenantId: string;
};
