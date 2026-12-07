export interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  role: 'student' | 'admin';
  is_active: boolean;
}

export interface StudentProfile {
  user_id: number;
  name: string;
  username: string;
  email: string;
  grade_level: string;
  tenth_marks: number;
  twelfth_marks: number;
  stream: string;
  math_score: number;
  physics_score: number;
  chemistry_score: number;
  biology_score: number;
  cs_score: number;
  problem_solving: number;
  interests: string[];
  career_preferences: string[];
  higher_ed_preference: string;
  preferred_locations: string[];
  budget_lpa_max: number;
  skills: string[];
  certificates: string[];
  updated_at?: string;
}

export interface CareerRecommendation {
  slug: string;
  title: string;
  category: string;
  archetype: string;
  confidence_pct: number;
  package_lpa: string;
  cagr: string;
  summary: string;
  matched_skills: string[];
  missing_skills: string[];
  degrees: string[];
  exams: string[];
  eligible: boolean;
  eligibility_status?: 'eligible' | 'probable' | 'uncertain' | 'ineligible';
  eligibility_note: string;
  is_meaningful_match?: boolean;
  match_tier?: string;
}

export interface ModelMetadata {
  model_version: string;
  classifier: string;
  training_samples: number;
  train_split_samples?: number;
  test_samples: number;
  feature_count: number;
  test_accuracy: number;
  macro_precision?: number;
  macro_recall?: number;
  macro_f1: number;
  cv_5fold_accuracy: number;
  classes: string[];
  per_class_metrics?: Record<
    string,
    { precision: number; recall: number; f1_score: number; support: number }
  >;
  confusion_matrix?: number[][];
  dataset_limitations?: string;
}

export interface PredictionRecord {
  id: number;
  model_version: string;
  predicted_career: string;
  top_recommendations: CareerRecommendation[];
  probabilities: Record<string, number>;
  readiness_score: number;
  gemini_explanation: string;
  confidence_tier?: string;
  uncertainty_warning?: string;
  stream_supported?: boolean;
  created_at?: string;
}

export interface CareerDomain {
  slug: string;
  title: string;
  category: string;
  archetype: string;
  package_lpa: string;
  cagr: string;
  summary: string;
  core_skills: string[];
  degrees: string[];
  exams: string[];
  min_12th: number;
  required_stream: string[];
  roadmap_7_stages?: [string, string, string][];
  overview?: string;
  specializations?: { title: string; focus: string }[];
  industry_applications?: string[];
  job_roles?: { role: string; responsibility: string }[];
  certifications?: string[];
  diploma_and_pg_options?: string[];
  advantages?: string[];
  limitations?: string[];
}

export interface CareerDomainDetailResponse {
  career: CareerDomain;
  courses: CourseItem[];
  colleges: College[];
  exams: EntranceExam[];
  scholarships: Scholarship[];
  projects: ProjectOpportunity[];
  internships: InternshipOpportunity[];
}

export interface AcademicStreamInfo {
  code: string;
  badge: string;
  title: string;
  description: string;
  core_subjects: string[];
  top_degrees: string[];
  entrance_exams: string[];
}

export interface College {
  id: number;
  slug: string;
  name: string;
  short_name: string;
  institution_type: 'Private' | 'Deemed' | 'Government' | 'Autonomous';
  state: string;
  city: string;
  nirf_rank: string;
  ranking_year?: number | null;
  naac_grade: string;
  courses: string[];
  entrance_exams: string[];
  eligibility_summary: string;
  annual_fee_inr: string;
  fee_numeric_lakh: number;
  fee_status?: 'verified' | 'unverified' | 'unknown' | string;
  highest_ctc: string;
  avg_ctc: string;
  placement_status?: 'verified' | 'unverified' | 'unknown' | string;
  verification_status: string;
  source_reference: string;
  website_url?: string;
  website_status?: 'verified' | 'unverified' | 'unknown' | string;
  admissions_url?: string;
  contact_info?: string;
  hostel_info?: string | null;
  scholarship_notes?: string | null;
  campus_facilities?: string | null;
  verified_at?: string;
  is_featured_premier: boolean;
  recommendation_score?: number;
  explanation?: string;
  match_reasons?: string[];
  budget_verified?: boolean;
  eligibility_fit?: 'eligible' | 'exploratory' | 'aspirational' | 'verify' | string;
  eligibility_hint?: string;
}

export interface CollegeStats {
  total: number;
  by_type: Record<string, number>;
  states_count: number;
  states: string[];
  verified_count: number;
}

export interface CourseItem {
  id: number;
  slug: string;
  title: string;
  provider: string;
  domain: string;
  level: string;
  duration: string;
  skills: string[];
  subjects?: string[];
  eligibility_summary?: string;
  min_marks_pct?: number;
  entrance_exams?: string[];
  fee_info?: string;
  career_outcomes?: string[];
  higher_study_options?: string[];
  career_slug: string;
  url: string;
  verification_status?: string;
  source_reference?: string;
  verified_at?: string;
  career_aligned?: boolean;
}

export interface RoadmapStage {
  id: number;
  stage_number: number;
  stage_label: string;
  timeframe: string;
  title: string;
  description: string;
  completed: boolean;
}

export interface Roadmap {
  id: number;
  career_slug: string;
  career_title: string;
  timeline_summary: string;
  ai_notes: string;
  progress_percent: number;
  stages: RoadmapStage[];
  created_at?: string;
}

export interface SavedItem {
  id: number;
  item_type: 'career' | 'college' | 'course';
  item_id: string;
  notes: string;
  created_at: string;
}

export interface ChatMessage {
  id: number | string;
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
  created_at?: string;
}

export interface SupportTicket {
  id: number;
  user_id?: number;
  student_name?: string;
  student_email?: string;
  category: 'query' | 'complaint' | 'feedback';
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  admin_reply: string;
  replied_by: string;
  created_at: string;
  updated_at?: string;
}

export interface AuditLogEntry {
  id: number;
  actor_email: string;
  action: string;
  resource: string;
  details: Record<string, unknown>;
  ip_address: string;
  created_at: string;
}

export interface EntranceExam {
  id: number;
  slug: string;
  name: string;
  short_name: string;
  category: string;
  stage_level?: string;
  conducting_body: string;
  eligible_streams: string[];
  min_12th_pct: number;
  exam_mode: string;
  exam_frequency: string;
  typical_window: string;
  application_deadline_iso?: string | null;
  exam_date_iso?: string | null;
  syllabus_summary: string;
  application_fee_info: string;
  application_procedure?: string | null;
  required_documents?: string[];
  official_url: string;
  registration_url: string;
  verification_status: string;
  source_reference: string;
  verified_at: string;
}

export interface Scholarship {
  id: number;
  slug: string;
  title: string;
  provider: string;
  category: string;
  eligible_streams: string[];
  min_marks_pct: number;
  max_family_income_lpa: number;
  award_amount_display: string;
  annual_benefit_lakh: number;
  renewal_criteria: string;
  required_documents: string[];
  application_window: string;
  deadline_iso?: string | null;
  official_url: string;
  verification_status: string;
  source_reference: string;
  verified_at: string;
  profile_match?: boolean;
  match_reason?: string;
  limitation_note?: string;
}

export interface FeePlanBreakdown {
  duration_years: number;
  gross_tuition_lakh: number;
  gross_living_lakh: number;
  gross_total_lakh: number;
  total_scholarship_offset_lakh: number;
  net_total_cost_lakh: number;
  family_contribution_lakh: number;
  loan_principal_lakh: number;
  estimated_monthly_emi_inr: number;
  total_loan_repayment_lakh: number;
  estimated_interest_cost_lakh: number;
  disclaimer: string;
}

export interface ApplicationChecklistStep {
  label: string;
  done: boolean;
}

export interface ApplicationTrackerItem {
  id: number;
  item_type: 'college' | 'exam' | 'scholarship';
  reference_slug: string;
  title: string;
  status: 'shortlisted' | 'preparing' | 'applied' | 'admitted_awarded' | 'archived';
  deadline_date: string;
  priority: 'high' | 'medium' | 'low';
  official_url: string;
  notes: string;
  checklist: ApplicationChecklistStep[];
  created_at: string;
  updated_at: string;
}

export interface StudentEvaluation {
  id: number;
  student_name?: string;
  student_email?: string;
  target_type: 'prediction' | 'counselor' | 'roadmap' | 'platform';
  target_id: string;
  rating: number;
  helpful_accuracy: 'accurate' | 'partially_accurate' | 'needs_improvement';
  outcome_status: 'exploring' | 'shortlisting' | 'applied' | 'enrolled';
  comment: string;
  created_at: string;
}

export interface ProjectOpportunity {
  id: number;
  slug: string;
  title: string;
  domain: string;
  career_slug: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  objective: string;
  required_skills: string[];
  tech_stack: string[];
  implementation_steps: string[];
  resources: Array<{ label: string; url: string }>;
  estimated_duration: string;
  recommended_score?: number;
  career_aligned?: boolean;
  progress_status?: 'saved' | 'in_progress' | 'completed' | null;
  github_url?: string;
  notes?: string;
}

export interface InternshipOpportunity {
  id: number;
  slug: string;
  title: string;
  organization: string;
  domain: string;
  career_slug: string;
  location: string;
  mode: string;
  duration: string;
  eligibility_summary: string;
  skills: string[];
  stipend_or_type: string;
  application_url: string;
  source_reference: string;
  verification_status: 'verified' | 'unverified' | 'expired';
  expires_at: string;
  verified_at: string;
  tracker_status?: 'saved' | 'preparing' | 'applied' | 'shortlisted' | 'closed' | null;
  tracker_notes?: string;
  recommended_score?: number;
  career_aligned?: boolean;
  matched_skills?: string[];
  relevance_reasons?: string[];
  stage_fit?: string;
  is_expired?: boolean;
  verification_warning?: string;
}

export interface ResumeEducationItem {
  degree: string;
  institution: string;
  score: string;
  year: string;
}

export interface ResumeProjectItem {
  title: string;
  tech: string;
  summary: string;
  link: string;
}

export interface ResumeExperienceItem {
  role: string;
  organization: string;
  duration: string;
  highlights: string;
}

export interface StudentResume {
  id?: number;
  version_name: string;
  target_role: string;
  full_name: string;
  email: string;
  phone: string;
  location: string;
  linkedin_url: string;
  github_url: string;
  summary: string;
  education: ResumeEducationItem[];
  skills: string[];
  projects: ResumeProjectItem[];
  certifications: string[];
  experience: ResumeExperienceItem[];
  is_default: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MockInterviewQuestion {
  id: number;
  question: string;
  focus_keywords: string[];
}

export interface MockInterviewSession {
  id: number;
  career_slug: string;
  course_or_domain: string;
  interview_type: 'technical' | 'hr' | 'project';
  resume_id: number | null;
  questions: MockInterviewQuestion[];
  answers: Array<{ question_id: number; answer: string }>;
  feedback: {
    overall_score?: number;
    overall_feedback?: string;
    limitation_note?: string;
    per_question?: Array<{
      question_id: number;
      score: number;
      strengths: string;
      improvements: string;
    }>;
  };
  overall_score: number;
  provider: string;
  created_at: string;
  completed_at: string | null;
}

export interface DeadlineCalendarItem {
  source_type: 'application' | 'exam' | 'scholarship' | 'internship';
  source_id: string;
  title: string;
  status: string;
  priority: string;
  deadline_raw: string;
  deadline_iso: string;
  application_deadline_iso?: string | null;
  exam_date_iso?: string | null;
  days_remaining: number | null;
  lifecycle_state: 'dated_upcoming' | 'window_check' | 'expired' | 'completed';
  verification_status?: string;
  source_reference?: string;
  official_url: string;
  tracked: boolean;
}

export interface DeadlineNotificationItem {
  id: number;
  source_type: 'application' | 'exam' | 'scholarship' | 'internship';
  source_id: string;
  title: string;
  deadline_iso: string;
  deadline_display: string;
  trigger_window_days: number;
  channel: 'in_app';
  status: 'unread' | 'read' | 'expired' | 'completed';
  message: string;
  official_url: string;
  created_at: string;
  read_at: string | null;
}

export interface ReminderPreferences {
  enabled: boolean;
  lead_days: number[];
  timezone: string;
  timezone_label: string;
  supported_timezones: Array<{ id: string; label: string }>;
  include_exams: boolean;
  include_scholarships: boolean;
  include_applications: boolean;
}

export interface DeadlinesSummaryResponse {
  timezone: string;
  local_now: string;
  preferences: ReminderPreferences;
  calendar_items: DeadlineCalendarItem[];
  upcoming_deadlines: DeadlineCalendarItem[];
  expired_deadlines: DeadlineCalendarItem[];
  notifications: DeadlineNotificationItem[];
  unread_count: number;
  channel_disclosure: string;
}

export interface StudentWorkspaceResponse {
  student: {
    name: string;
    grade_level: string;
    stream: string;
    tenth_marks: number;
    twelfth_marks: number;
    budget_lpa_max: number;
    higher_ed_preference: string;
    preferred_locations: string[];
    skills: string[];
    profile_completeness_pct: number;
    missing_profile_fields: string[];
  };
  career_recommendations: {
    predicted_career: string | null;
    readiness_score: number | null;
    model_version: string | null;
    top_recommendations: CareerRecommendation[];
    total_runs: number;
  };
  next_actions: Array<{
    id: string;
    title: string;
    detail: string;
    route: string;
    cta: string;
    priority: 'high' | 'medium';
  }>;
  roadmap_summary: {
    active: {
      id: number;
      career_slug: string;
      career_title: string;
      timeline_summary: string;
      completed_stages: number;
      total_stages: number;
      progress_percent: number;
      next_stage: { stage_number: number; title: string; timeframe: string } | null;
    } | null;
    total_roadmaps: number;
  };
  recommended_courses: Array<{
    id: number;
    title: string;
    provider: string;
    domain: string;
    duration: string;
    career_slug: string;
    verification_status: string;
    matched_gap_skills: string[];
  }>;
  recommended_colleges: College[];
  saved_summary: {
    total: number;
    colleges: Array<{ id: number; item_id: string; title: string; short_name: string; route: string }>;
    courses: Array<{ id: number; item_id: string; title: string; route: string }>;
    careers: Array<{ id: number; item_id: string; title: string; route: string }>;
  };
  entrance_exams: {
    eligible_count: number;
    items: Array<{
      id: number;
      slug: string;
      short_name: string;
      name: string;
      category: string;
      typical_window: string;
      application_deadline_iso?: string | null;
      exam_date_iso?: string | null;
      verification_status: string;
    }>;
  };
  scholarships: {
    matched_count: number;
    items: Array<{
      id: number;
      slug: string;
      title: string;
      award_amount_display: string;
      annual_benefit_lakh: number;
      application_window: string;
      deadline_iso?: string | null;
    }>;
  };
  applications: {
    total: number;
    by_status: Record<string, number>;
    items: Array<{
      id: number;
      item_type: string;
      title: string;
      status: string;
      priority: string;
      deadline_date: string;
      checklist_done: number;
      checklist_total: number;
    }>;
  };
  deadlines: {
    upcoming: DeadlineCalendarItem[];
    unread_count: number;
    urgent_count: number;
    channel_disclosure: string;
  };
  projects: {
    tracked_count: number;
    completed_count: number;
    in_progress_count: number;
    recommended: ProjectOpportunity[];
  };
  internships: {
    tracked_count: number;
    verified_active_count: number;
    recommended: InternshipOpportunity[];
  };
  resume_readiness: {
    count: number;
    default_version: string | null;
    target_role: string;
    skills_count: number;
    projects_count: number;
    readiness_pct: number;
    next_tip: string;
  };
  interview_prep: {
    total_sessions: number;
    completed_sessions: number;
    latest_score: number | null;
    latest_domain: string | null;
  };
  skill_progress: {
    target_career: string;
    career_slug: string;
    matched_count: number;
    required_count: number;
    coverage_pct: number;
    matched_skills: string[];
    missing_skills: string[];
  };
  catalog_counts: {
    total_colleges: number;
    verified_colleges: number;
  };
}
