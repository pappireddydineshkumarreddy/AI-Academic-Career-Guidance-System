import axios from 'axios';
import type {
  AcademicStreamInfo,
  ApplicationChecklistStep,
  ApplicationTrackerItem,
  AuditLogEntry,
  CareerDomain,
  CareerDomainDetailResponse,
  CareerRecommendation,
  ChatMessage,
  College,
  CollegeStats,
  CourseItem,
  DeadlinesSummaryResponse,
  EntranceExam,
  FeePlanBreakdown,
  InternshipOpportunity,
  MockInterviewSession,
  ModelMetadata,
  PredictionRecord,
  ProjectOpportunity,
  Roadmap,
  SavedItem,
  Scholarship,
  StudentEvaluation,
  StudentProfile,
  StudentResume,
  StudentWorkspaceResponse,
  SupportTicket,
  User
} from '../types';

const TOKEN_KEY = 'careerai_jwt_token';

export function getStoredToken(): string {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token: string): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  ''
).replace(/\/$/, '');

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000
});

http.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const rawDetail = err?.response?.data?.detail;
    const formattedDetail = Array.isArray(rawDetail)
      ? rawDetail.map((d: { msg?: string; loc?: unknown[] }) => d?.msg || 'Validation error').join('; ')
      : rawDetail;
    const msg =
      formattedDetail ||
      err?.response?.data?.error ||
      err?.message ||
      'Request failed';
    return Promise.reject(new Error(String(msg)));
  }
);

export const authApi = {
  health: () => http.get('/api/health').then((r) => r.data),
  register: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    grade_level: string;
    stream: string;
  }) => http.post<{ token: string; user: User }>('/api/auth/register', payload).then((r) => r.data),
  login: (payload: {
    identifier: string;
    password: string;
    portal: 'student' | 'admin';
    remember_me: boolean;
  }) => http.post<{ token: string; user: User }>('/api/auth/login', payload).then((r) => r.data),
  forgotPassword: (payload: { identifier: string; new_password: string }) =>
    http.post<{ reset: boolean; message: string }>('/api/auth/forgot-password', payload).then((r) => r.data),
  changePassword: (payload: { current_password: string; new_password: string }) =>
    http
      .post<{ changed: boolean; message: string; token?: string }>('/api/auth/change-password', payload)
      .then((r) => r.data),
  logout: (all_sessions = false) =>
    http.post<{ logged_out: boolean; all_sessions: boolean }>(`/api/auth/logout?all_sessions=${all_sessions}`).then((r) => r.data),
  demo: (portal: 'student' | 'admin' = 'student') =>
    http.post<{ token: string; user: User }>(`/api/auth/demo?portal=${portal}`).then((r) => r.data),
  me: () => http.get<{ user: User }>('/api/auth/me').then((r) => r.data)
};

export const studentApi = {
  getProfile: () => http.get<{ profile: StudentProfile }>('/api/student/profile').then((r) => r.data),
  updateProfile: (payload: Partial<StudentProfile> & { interest_ratings?: Record<string, number> }) =>
    http.put<{ profile: StudentProfile }>('/api/student/profile', payload).then((r) => r.data),
  predict: (payload: Partial<StudentProfile> & { interest_ratings?: Record<string, number>; include_gemini_explanation?: boolean }) =>
    http
      .post<{
        prediction: PredictionRecord;
        all_ranked: CareerRecommendation[];
        model_metadata: ModelMetadata;
        gemini_provider: string;
      }>('/api/student/predict', payload)
      .then((r) => r.data),
  predictions: () => http.get<{ predictions: PredictionRecord[] }>('/api/student/predictions').then((r) => r.data),
  roadmaps: () => http.get<{ roadmaps: Roadmap[] }>('/api/student/roadmaps').then((r) => r.data),
  createRoadmap: (career_slug: string) =>
    http.post<{ roadmap: Roadmap; roadmaps: Roadmap[] }>('/api/student/roadmaps', { career_slug }).then((r) => r.data),
  toggleStage: (stageId: number, completed: boolean) =>
    http.patch<{ roadmaps: Roadmap[] }>(`/api/student/roadmaps/stages/${stageId}`, { completed }).then((r) => r.data),
  deleteRoadmap: (roadmapId: number) =>
    http.delete<{ roadmaps: Roadmap[] }>(`/api/student/roadmaps/${roadmapId}`).then((r) => r.data),
  saved: () => http.get<{ saved: SavedItem[] }>('/api/student/saved').then((r) => r.data),
  toggleSaved: (item_type: 'career' | 'college' | 'course', item_id: string, notes = '') =>
    http.post<{ action: string; saved: SavedItem[] }>('/api/student/saved', { item_type, item_id, notes }).then((r) => r.data),
  chatHistory: () => http.get<{ messages: ChatMessage[] }>('/api/student/chat').then((r) => r.data),
  sendChat: (message: string) =>
    http.post<{ reply: ChatMessage }>('/api/student/chat', { message }).then((r) => r.data),
  clearChat: () => http.delete('/api/student/chat').then((r) => r.data),
  tickets: () => http.get<{ tickets: SupportTicket[] }>('/api/student/tickets').then((r) => r.data),
  createTicket: (payload: { category: 'query' | 'complaint' | 'feedback'; subject: string; message: string }) =>
    http.post<{ ticket: SupportTicket }>('/api/student/tickets', payload).then((r) => r.data),
  matchedScholarships: () =>
    http
      .get<{ scholarships: Scholarship[]; student_stream: string; twelfth_marks: number }>('/api/student/scholarships/matched')
      .then((r) => r.data),
  applications: () =>
    http.get<{ applications: ApplicationTrackerItem[] }>('/api/student/applications').then((r) => r.data),
  createApplication: (payload: {
    item_type: 'college' | 'exam' | 'scholarship';
    reference_slug?: string;
    title: string;
    status?: ApplicationTrackerItem['status'];
    deadline_date?: string;
    priority?: ApplicationTrackerItem['priority'];
    official_url?: string;
    notes?: string;
    checklist?: ApplicationChecklistStep[];
  }) =>
    http
      .post<{ application: ApplicationTrackerItem; applications: ApplicationTrackerItem[] }>('/api/student/applications', payload)
      .then((r) => r.data),
  updateApplication: (
    itemId: number,
    payload: {
      status?: ApplicationTrackerItem['status'];
      deadline_date?: string;
      priority?: ApplicationTrackerItem['priority'];
      notes?: string;
      checklist?: ApplicationChecklistStep[];
    }
  ) =>
    http.patch<{ applications: ApplicationTrackerItem[] }>(`/api/student/applications/${itemId}`, payload).then((r) => r.data),
  deleteApplication: (itemId: number) =>
    http.delete<{ applications: ApplicationTrackerItem[] }>(`/api/student/applications/${itemId}`).then((r) => r.data),
  evaluations: () => http.get<{ evaluations: StudentEvaluation[] }>('/api/student/evaluations').then((r) => r.data),
  submitEvaluation: (payload: {
    target_type: 'prediction' | 'counselor' | 'roadmap' | 'platform';
    target_id?: string;
    rating: number;
    helpful_accuracy: 'accurate' | 'partially_accurate' | 'needs_improvement';
    outcome_status: 'exploring' | 'shortlisting' | 'applied' | 'enrolled';
    comment?: string;
  }) => http.post<{ evaluation: StudentEvaluation }>('/api/student/evaluations', payload).then((r) => r.data),
  projectsHub: () => http.get<{ projects: ProjectOpportunity[] }>('/api/student/projects/hub').then((r) => r.data),
  trackProject: (payload: {
    project_id: number;
    status: 'saved' | 'in_progress' | 'completed';
    github_url?: string;
    notes?: string;
  }) => http.post('/api/student/projects/track', payload).then((r) => r.data),
  deleteProjectTrack: (projectId: number) => http.delete(`/api/student/projects/track/${projectId}`).then((r) => r.data),
  internshipsHub: () => http.get<{ internships: InternshipOpportunity[] }>('/api/student/internships/hub').then((r) => r.data),
  trackInternship: (payload: {
    internship_id: number;
    status: 'saved' | 'preparing' | 'applied' | 'shortlisted' | 'closed';
    notes?: string;
  }) => http.post('/api/student/internships/track', payload).then((r) => r.data),
  deleteInternshipTrack: (internshipId: number) =>
    http.delete(`/api/student/internships/track/${internshipId}`).then((r) => r.data),
  prefillResume: () => http.get<{ prefill: StudentResume }>('/api/student/resumes/prefill').then((r) => r.data),
  resumes: () => http.get<{ resumes: StudentResume[] }>('/api/student/resumes').then((r) => r.data),
  createResume: (payload: StudentResume) =>
    http.post<{ resume: StudentResume; resumes: StudentResume[] }>('/api/student/resumes', payload).then((r) => r.data),
  updateResume: (resumeId: number, payload: StudentResume) =>
    http.put<{ resume: StudentResume; resumes: StudentResume[] }>(`/api/student/resumes/${resumeId}`, payload).then((r) => r.data),
  deleteResume: (resumeId: number) =>
    http.delete<{ resumes: StudentResume[] }>(`/api/student/resumes/${resumeId}`).then((r) => r.data),
  mockInterviews: () =>
    http.get<{ sessions: MockInterviewSession[] }>('/api/student/mock-interviews').then((r) => r.data),
  generateMockInterview: (payload: {
    career_slug: string;
    course_or_domain?: string;
    interview_type: 'technical' | 'hr' | 'project';
    resume_id?: number | null;
  }) => http.post<{ session: MockInterviewSession }>('/api/student/mock-interviews/generate', payload).then((r) => r.data),
  submitMockInterview: (sessionId: number, answers: Array<{ question_id: number; answer: string }>) =>
    http
      .post<{ session: MockInterviewSession }>(`/api/student/mock-interviews/${sessionId}/submit`, { answers })
      .then((r) => r.data),
  deadlinesSummary: () =>
    http.get<DeadlinesSummaryResponse>('/api/student/deadlines/summary').then((r) => r.data),
  syncReminders: () =>
    http.post<DeadlinesSummaryResponse>('/api/student/reminders/sync').then((r) => r.data),
  updateReminderPreferences: (payload: {
    enabled: boolean;
    lead_days: number[];
    timezone: string;
    include_exams: boolean;
    include_scholarships: boolean;
    include_applications: boolean;
  }) => http.put<DeadlinesSummaryResponse>('/api/student/reminders/preferences', payload).then((r) => r.data),
  markReminderRead: (notificationId: number, read = true) =>
    http.patch<DeadlinesSummaryResponse>(`/api/student/reminders/${notificationId}/read`, null, { params: { read } }).then((r) => r.data),
  markAllRemindersRead: () =>
    http.patch<DeadlinesSummaryResponse>('/api/student/reminders/read-all').then((r) => r.data),
  workspace: () =>
    http.get<StudentWorkspaceResponse>('/api/student/workspace').then((r) => r.data)
};

export const catalogApi = {
  modelInfo: () => http.get<{ model: ModelMetadata }>('/api/catalog/model-info').then((r) => r.data),
  careers: () =>
    http.get<{ careers: CareerDomain[]; streams: Record<string, AcademicStreamInfo> }>('/api/catalog/careers').then((r) => r.data),
  careerDetail: (slug: string) =>
    http.get<CareerDomainDetailResponse>(`/api/catalog/careers/${encodeURIComponent(slug)}`).then((r) => r.data),
  courses: (q = '', domain = 'all', career = '', skill = '') =>
    http.get<{ courses: CourseItem[] }>('/api/catalog/courses', { params: { q, domain, career, skill } }).then((r) => r.data),
  compareCourses: (ids: number[]) =>
    http.get<{ courses: CourseItem[] }>('/api/catalog/courses/compare', { params: { ids: ids.join(',') } }).then((r) => r.data),
  collegeStats: () => http.get<CollegeStats>('/api/catalog/colleges/stats').then((r) => r.data),
  colleges: (params: {
    q?: string;
    institution_type?: string;
    state?: string;
    course?: string;
    verification?: string;
    max_fee?: number;
    sort?: string;
    page?: number;
    limit?: number;
  }) =>
    http
      .get<{ total: number; page: number; limit: number; colleges: College[] }>('/api/catalog/colleges', { params })
      .then((r) => r.data),
  compareColleges: (ids: number[]) =>
    http
      .get<{ colleges: College[] }>('/api/catalog/colleges/compare', { params: { ids: ids.join(',') } })
      .then((r) => r.data),
  recommendColleges: () =>
    http
      .get<{ recommended_colleges: College[]; target_career: string }>('/api/catalog/colleges/recommend')
      .then((r) => r.data),
  predictPreview: (payload: Partial<StudentProfile> & { interest_ratings?: Record<string, number>; include_gemini_explanation?: boolean }) =>
    http
      .post<{
        prediction: PredictionRecord;
        all_ranked: CareerRecommendation[];
        model_metadata: ModelMetadata;
        gemini_provider: string;
      }>('/api/catalog/predict-preview', payload)
      .then((r) => r.data),
  counselorPreview: (message: string) =>
    http.post<{ reply: ChatMessage }>('/api/catalog/counselor-preview', { message }).then((r) => r.data),
  exams: (params?: { q?: string; category?: string; stream?: string; stage?: string }) =>
    http.get<{ exams: EntranceExam[]; total: number }>('/api/catalog/exams', { params }).then((r) => r.data),
  projects: (params?: { q?: string; domain?: string; level?: string }) =>
    http.get<{ projects: ProjectOpportunity[]; total: number }>('/api/catalog/projects', { params }).then((r) => r.data),
  internships: (params?: { q?: string; domain?: string; status?: string }) =>
    http.get<{ internships: InternshipOpportunity[]; total: number }>('/api/catalog/internships', { params }).then((r) => r.data),
  scholarships: (params?: { q?: string; category?: string; stream?: string; max_income?: number }) =>
    http.get<{ scholarships: Scholarship[]; total: number }>('/api/catalog/scholarships', { params }).then((r) => r.data),
  computeFeePlan: (payload: {
    annual_tuition_lakh: number;
    duration_years: number;
    annual_living_lakh: number;
    annual_scholarship_lakh: number;
    family_contribution_lakh: number;
    loan_interest_rate_pct: number;
    loan_tenure_years: number;
  }) => http.post<{ plan: FeePlanBreakdown }>('/api/catalog/fee-plan', payload).then((r) => r.data)
};

export const adminApi = {
  dashboard: () => http.get('/api/admin/dashboard').then((r) => r.data),
  students: () => http.get('/api/admin/students').then((r) => r.data),
  studentDetail: (userId: number) => http.get(`/api/admin/students/${userId}`).then((r) => r.data),
  setStudentStatus: (userId: number, is_active: boolean) =>
    http.patch(`/api/admin/students/${userId}/status`, { is_active }).then((r) => r.data),
  tickets: () => http.get<{ tickets: SupportTicket[] }>('/api/admin/tickets').then((r) => r.data),
  replyTicket: (ticketId: number, payload: { status: 'open' | 'in_progress' | 'resolved'; admin_reply: string }) =>
    http.patch(`/api/admin/tickets/${ticketId}`, payload).then((r) => r.data),
  auditLogs: (limit = 60) =>
    http.get<{ logs: AuditLogEntry[] }>('/api/admin/audit-logs', { params: { limit } }).then((r) => r.data),
  addCollege: (payload: Record<string, unknown>) =>
    http.post('/api/admin/colleges', payload).then((r) => r.data),
  verifyCollege: (collegeId: number, verification_status: string) =>
    http.patch(`/api/admin/colleges/${collegeId}/verify`, { verification_status }).then((r) => r.data),
  updateCollege: (collegeId: number, payload: Record<string, unknown>) =>
    http.patch(`/api/admin/colleges/${collegeId}`, payload).then((r) => r.data),
  deleteCollege: (collegeId: number) =>
    http.delete(`/api/admin/colleges/${collegeId}`).then((r) => r.data),
  addCourse: (payload: Record<string, unknown>) =>
    http.post('/api/admin/courses', payload).then((r) => r.data),
  verifyCourse: (courseId: number, verification_status: string) =>
    http.patch(`/api/admin/courses/${courseId}/verify`, { verification_status }).then((r) => r.data),
  updateCourse: (courseId: number, payload: Record<string, unknown>) =>
    http.patch(`/api/admin/courses/${courseId}`, payload).then((r) => r.data),
  deleteCourse: (courseId: number) =>
    http.delete(`/api/admin/courses/${courseId}`).then((r) => r.data),
  retrainModel: () => http.post<{ model: ModelMetadata }>('/api/admin/ml/retrain').then((r) => r.data),
  evaluations: () => http.get<{ evaluations: StudentEvaluation[] }>('/api/admin/evaluations').then((r) => r.data),
  addExam: (payload: Record<string, unknown>) => http.post('/api/admin/exams', payload).then((r) => r.data),
  verifyExam: (examId: number, verification_status: string) =>
    http.patch(`/api/admin/exams/${examId}/verify`, { verification_status }).then((r) => r.data),
  updateExam: (examId: number, payload: Record<string, unknown>) =>
    http.patch(`/api/admin/exams/${examId}`, payload).then((r) => r.data),
  deleteExam: (examId: number) => http.delete(`/api/admin/exams/${examId}`).then((r) => r.data),
  addScholarship: (payload: Record<string, unknown>) => http.post('/api/admin/scholarships', payload).then((r) => r.data),
  verifyScholarship: (scholarshipId: number, verification_status: string) =>
    http.patch(`/api/admin/scholarships/${scholarshipId}/verify`, { verification_status }).then((r) => r.data),
  updateScholarship: (scholarshipId: number, payload: Record<string, unknown>) =>
    http.patch(`/api/admin/scholarships/${scholarshipId}`, payload).then((r) => r.data),
  deleteScholarship: (scholarshipId: number) =>
    http.delete(`/api/admin/scholarships/${scholarshipId}`).then((r) => r.data),
  addProject: (payload: Record<string, unknown>) => http.post('/api/admin/projects', payload).then((r) => r.data),
  deleteProject: (projectId: number) => http.delete(`/api/admin/projects/${projectId}`).then((r) => r.data),
  addInternship: (payload: Record<string, unknown>) => http.post('/api/admin/internships', payload).then((r) => r.data),
  updateInternshipStatus: (internshipId: number, verification_status: string, expires_at?: string) =>
    http.patch(`/api/admin/internships/${internshipId}/status`, { verification_status, expires_at }).then((r) => r.data),
  updateInternship: (internshipId: number, payload: Record<string, unknown>) =>
    http.patch(`/api/admin/internships/${internshipId}`, payload).then((r) => r.data),
  deleteInternship: (internshipId: number) => http.delete(`/api/admin/internships/${internshipId}`).then((r) => r.data)
};
