import json
from pydantic import BaseModel, Field, field_validator


def _validate_str_list(values: list[str] | None, *, max_items: int = 30, max_item_len: int = 120) -> list[str] | None:
    if values is None:
        return None
    if len(values) > max_items:
        raise ValueError(f"List exceeds maximum allowed entries ({max_items}).")
    cleaned: list[str] = []
    for item in values:
        text = str(item).strip()
        if len(text) > max_item_len:
            raise ValueError(f"List item exceeds maximum length ({max_item_len} characters).")
        cleaned.append(text)
    return cleaned


def _validate_dict_list(
    values: list[dict] | None,
    *,
    max_items: int = 25,
    max_keys: int = 12,
    max_val_len: int = 800,
    max_json_len: int = 2400,
) -> list[dict] | None:
    if values is None:
        return None
    if len(values) > max_items:
        raise ValueError(f"List exceeds maximum allowed items ({max_items}).")
    out: list[dict] = []
    for entry in values:
        if not isinstance(entry, dict):
            raise ValueError("Each item must be a valid key-value object.")
        if len(entry) > max_keys:
            raise ValueError(f"Object exceeds maximum key limit ({max_keys}).")
        sanitized: dict[str, object] = {}
        for k, v in entry.items():
            key = str(k).strip()
            if not key or len(key) > 64:
                raise ValueError("Object keys must be 1..64 characters.")
            if isinstance(v, (dict, list)):
                raise ValueError("Nested container objects are not allowed inside entry fields.")
            if isinstance(v, str):
                if len(v) > max_val_len:
                    raise ValueError(f"Field '{key}' exceeds maximum length ({max_val_len}).")
                sanitized[key] = v
            elif isinstance(v, (bool, int, float)) or v is None:
                sanitized[key] = v
            else:
                raise ValueError(f"Unsupported value type for '{key}'.")
        if len(json.dumps(sanitized)) > max_json_len:
            raise ValueError("Object payload exceeds maximum allowed size.")
        out.append(sanitized)
    return out


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    username: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=5, max_length=180)
    password: str = Field(..., min_length=8, max_length=128)
    grade_level: str = "12th"
    stream: str = "MPC"


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=180)
    password: str = Field(..., min_length=4, max_length=128)
    portal: str = "student"  # 'student' | 'admin'
    remember_me: bool = False


class ForgotPasswordRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=180)
    new_password: str = Field(..., min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=4, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class ProfileWizardUpdate(BaseModel):
    name: str | None = None
    grade_level: str = "12th"
    tenth_marks: float = Field(85.0, ge=35, le=100)
    twelfth_marks: float = Field(85.0, ge=35, le=100)
    stream: str = "MPC"
    math_score: float = Field(85.0, ge=0, le=100)
    physics_score: float = Field(80.0, ge=0, le=100)
    chemistry_score: float = Field(78.0, ge=0, le=100)
    biology_score: float = Field(60.0, ge=0, le=100)
    cs_score: float = Field(85.0, ge=0, le=100)
    problem_solving: float = Field(8.0, ge=1, le=10)
    interests: list[str] = Field(default_factory=list)
    career_preferences: list[str] = Field(default_factory=list)
    higher_ed_preference: str = "B.Tech / Engineering"
    preferred_locations: list[str] = Field(default_factory=list)
    budget_lpa_max: float = Field(4.0, ge=0.1, le=50)
    skills: list[str] = Field(default_factory=list)
    certificates: list[str] = Field(default_factory=list)  # Optional after 12th
    interest_ratings: dict[str, float] = Field(default_factory=dict)

    @field_validator("interests", "preferred_locations", mode="before")
    @classmethod
    def _cap_profile_lists(cls, v):
        return _validate_str_list(v, max_items=25, max_item_len=100) if isinstance(v, list) else v

    @field_validator("career_preferences", mode="before")
    @classmethod
    def _cap_career_prefs(cls, v):
        return _validate_str_list(v, max_items=15, max_item_len=100) if isinstance(v, list) else v

    @field_validator("skills", "certificates", mode="before")
    @classmethod
    def _cap_skills_certs(cls, v):
        return _validate_str_list(v, max_items=40, max_item_len=120) if isinstance(v, list) else v

    @field_validator("interest_ratings")
    @classmethod
    def _cap_interest_ratings(cls, v: dict[str, float]):
        if len(v) > 25:
            raise ValueError("Too many interest rating entries (max 25).")
        for k, score in v.items():
            if len(str(k)) > 64:
                raise ValueError("Interest key exceeds 64 characters.")
            if not (0.0 <= float(score) <= 10.0):
                raise ValueError("Interest ratings must be between 0 and 10.")
        return v


class PredictRequest(ProfileWizardUpdate):
    include_gemini_explanation: bool = True


class RoadmapCreateRequest(BaseModel):
    career_slug: str = Field(..., min_length=2, max_length=80)


class RoadmapStageToggleRequest(BaseModel):
    completed: bool


class BookmarkToggleRequest(BaseModel):
    item_type: str = Field(..., pattern="^(career|college|course)$")
    item_id: str = Field(..., min_length=1, max_length=120)
    notes: str = ""


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class SupportTicketCreateRequest(BaseModel):
    category: str = Field("query", pattern="^(query|complaint|feedback)$")
    subject: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=5, max_length=3000)


class AdminTicketReplyRequest(BaseModel):
    status: str = Field(..., pattern="^(open|in_progress|resolved)$")
    admin_reply: str = Field(..., min_length=2, max_length=3000)


class AdminCollegeCreateRequest(BaseModel):
    name: str = Field(..., min_length=3, max_length=240)
    short_name: str = Field(..., min_length=2, max_length=120)
    institution_type: str = Field(..., pattern="^(Private|Deemed|Government|Autonomous)$")
    state: str = Field(..., min_length=2, max_length=80)
    city: str = Field(..., min_length=2, max_length=80)
    nirf_rank: str = "Not Ranked"
    naac_grade: str = "Not Listed"
    courses: list[str] = Field(default_factory=list)
    entrance_exams: list[str] = Field(default_factory=list)
    eligibility_summary: str = "12th Pass >= 50%"
    annual_fee_inr: str = "Verify on official portal"
    fee_numeric_lakh: float = 2.0
    highest_ctc: str = "Verify on official portal"
    avg_ctc: str = "Verify on official portal"
    verification_status: str = "verified"
    source_reference: str = "Admin Verified Entry"
    website_url: str = ""
    admissions_url: str = ""
    contact_info: str = ""
    verified_at: str = ""
    is_featured_premier: bool = False


class AdminUserStatusRequest(BaseModel):
    is_active: bool


class AdminCourseCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    provider: str = Field(..., min_length=2, max_length=120)
    domain: str = Field(..., min_length=2, max_length=100)
    level: str = "Intermediate"
    duration: str = "8 Weeks"
    skills: list[str] = Field(default_factory=list)
    subjects: list[str] = Field(default_factory=list)
    eligibility_summary: str = "Unverified — check provider portal"
    min_marks_pct: float = Field(0.0, ge=0, le=100)
    entrance_exams: list[str] = Field(default_factory=list)
    fee_info: str = "Unverified — verify fee on provider portal"
    career_outcomes: list[str] = Field(default_factory=list)
    higher_study_options: list[str] = Field(default_factory=list)
    career_slug: str = "ai-ml-engineer"
    url: str = ""
    verification_status: str = Field("unverified", pattern="^(verified|unverified)$")
    source_reference: str = ""
    verified_at: str = ""


class AdminCollegeVerifyRequest(BaseModel):
    verification_status: str = Field(..., pattern="^(verified|aicte_ugc_listed|pending_verification)$")


class FeePlanRequest(BaseModel):
    annual_tuition_lakh: float = Field(2.0, ge=0.05, le=40.0)
    duration_years: int = Field(4, ge=1, le=6)
    annual_living_lakh: float = Field(0.85, ge=0.0, le=15.0)
    annual_scholarship_lakh: float = Field(0.0, ge=0.0, le=20.0)
    family_contribution_lakh: float = Field(2.0, ge=0.0, le=100.0)
    loan_interest_rate_pct: float = Field(9.5, ge=1.0, le=24.0)
    loan_tenure_years: int = Field(7, ge=1, le=15)


class ApplicationTrackerCreateRequest(BaseModel):
    item_type: str = Field(..., pattern="^(college|exam|scholarship)$")
    reference_slug: str = Field("", max_length=140)
    title: str = Field(..., min_length=2, max_length=240)
    status: str = Field("shortlisted", pattern="^(shortlisted|preparing|applied|admitted_awarded|archived)$")
    deadline_date: str = Field("", max_length=180)
    priority: str = Field("medium", pattern="^(high|medium|low)$")
    official_url: str = Field("", max_length=300)
    notes: str = Field("", max_length=2000)
    checklist: list[dict] = Field(default_factory=list)

    @field_validator("checklist")
    @classmethod
    def _validate_app_checklist(cls, v: list[dict]):
        return _validate_dict_list(v, max_items=25, max_keys=4, max_val_len=240, max_json_len=500)


class ApplicationTrackerUpdateRequest(BaseModel):
    status: str | None = Field(None, pattern="^(shortlisted|preparing|applied|admitted_awarded|archived)$")
    deadline_date: str | None = Field(None, max_length=180)
    priority: str | None = Field(None, pattern="^(high|medium|low)$")
    notes: str | None = Field(None, max_length=2000)
    checklist: list[dict] | None = None

    @field_validator("checklist")
    @classmethod
    def _validate_upd_checklist(cls, v: list[dict] | None):
        return _validate_dict_list(v, max_items=25, max_keys=4, max_val_len=240, max_json_len=500)


class StudentEvaluationCreateRequest(BaseModel):
    target_type: str = Field("platform", pattern="^(prediction|counselor|roadmap|platform)$")
    target_id: str = Field("", max_length=80)
    rating: int = Field(..., ge=1, le=5)
    helpful_accuracy: str = Field("accurate", pattern="^(accurate|partially_accurate|needs_improvement)$")
    outcome_status: str = Field("exploring", pattern="^(exploring|shortlisting|applied|enrolled)$")
    comment: str = Field("", max_length=2000)


class AdminExamCreateRequest(BaseModel):
    name: str = Field(..., min_length=3, max_length=200)
    short_name: str = Field(..., min_length=2, max_length=80)
    category: str = Field(..., min_length=2, max_length=60)
    stage_level: str = Field("after_12th", pattern="^(after_12th|after_12th_and_pg|postgraduate)$")
    conducting_body: str = Field(..., min_length=2, max_length=180)
    eligible_streams: list[str] = Field(default_factory=list)
    min_12th_pct: float = Field(50.0, ge=0, le=100)
    exam_mode: str = "Computer-Based Test (CBT)"
    exam_frequency: str = "Annual"
    typical_window: str = "Verify on official portal"
    application_deadline_iso: str | None = Field(None, pattern=r"^(\d{4}-\d{2}-\d{2})?$")
    exam_date_iso: str | None = Field(None, pattern=r"^(\d{4}-\d{2}-\d{2})?$")
    syllabus_summary: str = ""
    application_fee_info: str = "Verify category fee on official portal"
    official_url: str = ""
    registration_url: str = ""
    verification_status: str = "verified"
    source_reference: str = "Admin Verified Entry"
    verified_at: str = "2026-11-29"


class AdminScholarshipCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=240)
    provider: str = Field(..., min_length=2, max_length=180)
    category: str = Field("Government Merit", min_length=2, max_length=80)
    eligible_streams: list[str] = Field(default_factory=list)
    min_marks_pct: float = Field(50.0, ge=0, le=100)
    max_family_income_lpa: float = Field(0.0, ge=0, le=50)
    award_amount_display: str = Field(..., min_length=2, max_length=200)
    annual_benefit_lakh: float = Field(0.25, ge=0, le=20)
    renewal_criteria: str = ""
    required_documents: list[str] = Field(default_factory=list)
    application_window: str = "Verify on official portal"
    deadline_iso: str | None = Field(None, pattern=r"^(\d{4}-\d{2}-\d{2})?$")
    official_url: str = ""
    verification_status: str = "verified"
    source_reference: str = "Admin Verified Entry"
    verified_at: str = "2026-11-29"


class AdminRecordVerifyRequest(BaseModel):
    verification_status: str = Field(..., pattern="^(verified|pending_verification)$")


class ProjectProgressUpsertRequest(BaseModel):
    project_id: int
    status: str = Field("saved", pattern="^(saved|in_progress|completed)$")
    github_url: str = Field("", max_length=300)
    notes: str = Field("", max_length=1500)


class InternshipTrackUpsertRequest(BaseModel):
    internship_id: int
    status: str = Field("saved", pattern="^(saved|preparing|applied|shortlisted|closed)$")
    notes: str = Field("", max_length=1500)


class AdminProjectCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=220)
    domain: str = Field(..., min_length=2, max_length=80)
    career_slug: str = "software-developer"
    level: str = Field("Intermediate", pattern="^(Beginner|Intermediate|Advanced)$")
    objective: str = Field(..., min_length=8, max_length=2000)
    required_skills: list[str] = Field(default_factory=list)
    tech_stack: list[str] = Field(default_factory=list)
    implementation_steps: list[str] = Field(default_factory=list)
    resources: list[dict] = Field(default_factory=list)
    estimated_duration: str = "2-3 Weeks"

    @field_validator("required_skills", "tech_stack", "implementation_steps")
    @classmethod
    def _cap_proj_lists(cls, v: list[str]):
        return _validate_str_list(v, max_items=25, max_item_len=240)

    @field_validator("resources")
    @classmethod
    def _cap_proj_resources(cls, v: list[dict]):
        return _validate_dict_list(v, max_items=15, max_keys=6, max_val_len=400, max_json_len=1000)


class AdminInternshipCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=240)
    organization: str = Field(..., min_length=2, max_length=180)
    domain: str = Field(..., min_length=2, max_length=80)
    career_slug: str = "software-developer"
    location: str = "India / Official Portal"
    mode: str = "Online Portal"
    duration: str = "Verify on official portal"
    eligibility_summary: str = ""
    skills: list[str] = Field(default_factory=list)
    stipend_or_type: str = "Verify on official listing"
    application_url: str = ""
    source_reference: str = "Admin Added Listing"
    verification_status: str = Field("unverified", pattern="^(verified|unverified|expired)$")
    expires_at: str = ""
    verified_at: str = ""


class AdminInternshipStatusRequest(BaseModel):
    verification_status: str = Field(..., pattern="^(verified|unverified|expired)$")
    expires_at: str | None = None


class StudentResumePayload(BaseModel):
    version_name: str = Field(..., min_length=2, max_length=120)
    target_role: str = Field("", max_length=140)
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=4, max_length=180)
    phone: str = Field("", max_length=40)
    location: str = Field("", max_length=120)
    linkedin_url: str = Field("", max_length=240)
    github_url: str = Field("", max_length=240)
    summary: str = Field("", max_length=2500)
    education: list[dict] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    projects: list[dict] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)
    experience: list[dict] = Field(default_factory=list)
    is_default: bool = False

    @field_validator("skills", "certifications")
    @classmethod
    def _cap_resume_lists(cls, v: list[str]):
        return _validate_str_list(v, max_items=40, max_item_len=160)

    @field_validator("education", "projects", "experience")
    @classmethod
    def _cap_resume_sections(cls, v: list[dict]):
        return _validate_dict_list(v, max_items=20, max_keys=10, max_val_len=800, max_json_len=2400)


class MockInterviewGenerateRequest(BaseModel):
    career_slug: str = Field("ai-ml-engineer", min_length=2, max_length=80)
    course_or_domain: str = Field("", max_length=140)
    interview_type: str = Field("technical", pattern="^(technical|hr|project)$")
    resume_id: int | None = None


class MockInterviewAnswerItem(BaseModel):
    question_id: int
    answer: str = Field(..., min_length=1, max_length=3000)


class MockInterviewSubmitRequest(BaseModel):
    answers: list[MockInterviewAnswerItem] = Field(..., min_length=1, max_length=10)


class ReminderPreferencesUpdateRequest(BaseModel):
    enabled: bool = True
    lead_days: list[int] = Field(default_factory=lambda: [30, 14, 7, 3, 1], max_length=10)
    timezone: str = Field("Asia/Kolkata", max_length=80)
    include_exams: bool = True
    include_scholarships: bool = True
    include_applications: bool = True

    @field_validator("lead_days")
    @classmethod
    def _validate_lead_days(cls, v: list[int]):
        for d in v:
            if not (1 <= int(d) <= 365):
                raise ValueError("Lead days must be integers between 1 and 365.")
        return v


class AdminCollegeUpdateRequest(BaseModel):
    annual_fee_inr: str | None = Field(None, max_length=80)
    fee_numeric_lakh: float | None = Field(None, ge=0.0, le=50.0)
    highest_ctc: str | None = Field(None, max_length=60)
    avg_ctc: str | None = Field(None, max_length=60)
    website_url: str | None = Field(None, max_length=300)
    admissions_url: str | None = Field(None, max_length=300)
    contact_info: str | None = Field(None, max_length=240)
    eligibility_summary: str | None = Field(None, max_length=260)
    ranking_year: int | None = Field(None, ge=1990, le=2100)
    hostel_info: str | None = Field(None, max_length=600)
    scholarship_notes: str | None = Field(None, max_length=600)
    campus_facilities: str | None = Field(None, max_length=600)
    verification_status: str | None = Field(None, pattern="^(verified|aicte_ugc_listed|pending_verification)$")
    source_reference: str | None = Field(None, max_length=200)
    verified_at: str | None = Field(None, max_length=40)


class AdminCourseUpdateRequest(BaseModel):
    duration: str | None = Field(None, max_length=60)
    eligibility_summary: str | None = Field(None, max_length=260)
    min_marks_pct: float | None = Field(None, ge=0.0, le=100.0)
    fee_info: str | None = Field(None, max_length=160)
    url: str | None = Field(None, max_length=255)
    verification_status: str | None = Field(None, pattern="^(verified|unverified)$")
    source_reference: str | None = Field(None, max_length=220)
    verified_at: str | None = Field(None, max_length=40)


class AdminExamUpdateRequest(BaseModel):
    typical_window: str | None = Field(None, max_length=180)
    application_deadline_iso: str | None = Field(None, pattern=r"^(\d{4}-\d{2}-\d{2})?$")
    exam_date_iso: str | None = Field(None, pattern=r"^(\d{4}-\d{2}-\d{2})?$")
    application_procedure: str | None = Field(None, max_length=2000)
    required_documents: list[str] | None = None
    official_url: str | None = Field(None, max_length=300)
    registration_url: str | None = Field(None, max_length=300)
    verification_status: str | None = Field(None, pattern="^(verified|pending_verification|unverified)$")
    source_reference: str | None = Field(None, max_length=220)
    verified_at: str | None = Field(None, max_length=40)


class AdminScholarshipUpdateRequest(BaseModel):
    award_amount_display: str | None = Field(None, max_length=200)
    annual_benefit_lakh: float | None = Field(None, ge=0.0, le=20.0)
    application_window: str | None = Field(None, max_length=200)
    deadline_iso: str | None = Field(None, pattern=r"^(\d{4}-\d{2}-\d{2})?$")
    official_url: str | None = Field(None, max_length=300)
    verification_status: str | None = Field(None, pattern="^(verified|pending_verification|unverified)$")
    source_reference: str | None = Field(None, max_length=220)
    verified_at: str | None = Field(None, max_length=40)


class AdminInternshipUpdateRequest(BaseModel):
    application_url: str | None = Field(None, max_length=300)
    verification_status: str | None = Field(None, pattern="^(verified|unverified|expired)$")
    expires_at: str | None = Field(None, max_length=40)
    source_reference: str | None = Field(None, max_length=220)
    verified_at: str | None = Field(None, max_length=40)
