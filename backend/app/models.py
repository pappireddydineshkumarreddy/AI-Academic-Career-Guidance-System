from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    username = Column(String(80), unique=True, index=True, nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    role = Column(String(20), default="student", nullable=False)  # 'student' | 'admin'
    is_active = Column(Boolean, default=True, nullable=False)
    token_version = Column(Integer, default=1, server_default="1", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    profile = relationship("StudentProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    grade_level = Column(String(40), default="12th", nullable=False)
    tenth_marks = Column(Float, default=85.0, nullable=False)
    twelfth_marks = Column(Float, default=86.0, nullable=False)
    stream = Column(String(40), default="MPC", nullable=False)  # MPC, BiPC, MEC, CEC, Humanities, Diploma
    math_score = Column(Float, default=85.0, nullable=False)
    physics_score = Column(Float, default=82.0, nullable=False)
    chemistry_score = Column(Float, default=80.0, nullable=False)
    biology_score = Column(Float, default=60.0, nullable=False)
    cs_score = Column(Float, default=88.0, nullable=False)
    problem_solving = Column(Float, default=8.0, nullable=False)  # 1-10
    interests_json = Column(Text, default="[]", nullable=False)
    career_preferences_json = Column(Text, default="[]", nullable=False)
    higher_ed_preference = Column(String(80), default="B.Tech / Engineering", nullable=False)
    preferred_locations_json = Column(Text, default='["Tamil Nadu", "Karnataka", "Telangana"]', nullable=False)
    budget_lpa_max = Column(Float, default=4.0, nullable=False)
    skills_json = Column(Text, default='["Python", "SQL", "Mathematics"]', nullable=False)
    certificates_json = Column(Text, default="[]", nullable=False)  # Optional after 12th
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="profile")


class PredictionRecord(Base):
    __tablename__ = "prediction_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    model_version = Column(String(40), nullable=False)
    input_features_json = Column(Text, nullable=False)
    predicted_career = Column(String(120), nullable=False)
    top_recommendations_json = Column(Text, nullable=False)
    probabilities_json = Column(Text, nullable=False)
    readiness_score = Column(Float, nullable=False)
    gemini_explanation = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class College(Base):
    __tablename__ = "colleges"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(140), unique=True, index=True, nullable=False)
    name = Column(String(240), index=True, nullable=False)
    short_name = Column(String(120), nullable=False)
    institution_type = Column(String(40), index=True, nullable=False)  # Private | Deemed | Government | Autonomous
    state = Column(String(80), index=True, nullable=False)
    city = Column(String(80), index=True, nullable=False)
    nirf_rank = Column(String(60), default="Not Ranked", nullable=False)
    naac_grade = Column(String(60), default="Not Listed", nullable=False)
    courses_json = Column(Text, default="[]", nullable=False)
    entrance_exams_json = Column(Text, default="[]", nullable=False)
    eligibility_summary = Column(String(260), default="", nullable=False)
    annual_fee_inr = Column(String(80), default="Verify on official site", nullable=False)
    fee_numeric_lakh = Column(Float, default=2.0, nullable=False)
    highest_ctc = Column(String(60), default="Verify on official site", nullable=False)
    avg_ctc = Column(String(60), default="Verify on official site", nullable=False)
    verification_status = Column(String(40), default="verified", nullable=False)
    source_reference = Column(String(200), default="NIRF / AICTE / UGC Public Registry", nullable=False)
    website_url = Column(String(300), default="", nullable=False)
    admissions_url = Column(String(300), default="", nullable=False)
    contact_info = Column(String(240), default="", nullable=False)
    verified_at = Column(String(40), default="", nullable=False)
    is_featured_premier = Column(Boolean, default=False, nullable=False)
    ranking_year = Column(Integer, nullable=True)
    hostel_info = Column(Text, nullable=True)
    scholarship_notes = Column(Text, nullable=True)
    campus_facilities = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class CourseItem(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(120), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    provider = Column(String(120), nullable=False)
    domain = Column(String(100), index=True, nullable=False)
    level = Column(String(60), nullable=False)
    duration = Column(String(60), nullable=False)
    skills_json = Column(Text, default="[]", nullable=False)
    subjects_json = Column(Text, default="[]", nullable=False)
    eligibility_summary = Column(String(260), default="Unverified — check provider portal", nullable=False)
    min_marks_pct = Column(Float, default=0.0, nullable=False)
    entrance_exams_json = Column(Text, default="[]", nullable=False)
    fee_info = Column(String(160), default="Unverified — verify fee on provider portal", nullable=False)
    career_outcomes_json = Column(Text, default="[]", nullable=False)
    higher_study_options_json = Column(Text, default="[]", nullable=False)
    career_slug = Column(String(80), nullable=False)
    url = Column(String(255), default="", nullable=False)
    verification_status = Column(String(40), default="unverified", nullable=False)
    source_reference = Column(String(220), default="", nullable=False)
    verified_at = Column(String(40), default="", nullable=False)


class Roadmap(Base):
    __tablename__ = "roadmaps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    career_slug = Column(String(80), nullable=False)
    career_title = Column(String(160), nullable=False)
    timeline_summary = Column(String(120), nullable=False)
    ai_notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    stages = relationship("RoadmapStage", back_populates="roadmap", cascade="all, delete-orphan", order_by="RoadmapStage.stage_order")


class RoadmapStage(Base):
    __tablename__ = "roadmap_stages"

    id = Column(Integer, primary_key=True, index=True)
    roadmap_id = Column(Integer, ForeignKey("roadmaps.id", ondelete="CASCADE"), index=True, nullable=False)
    stage_number = Column(Integer, nullable=False)
    stage_label = Column(String(120), nullable=False)
    timeframe = Column(String(80), nullable=False)
    title = Column(String(220), nullable=False)
    description = Column(Text, nullable=False)
    completed = Column(Boolean, default=False, nullable=False)
    stage_order = Column(Integer, default=0, nullable=False)

    roadmap = relationship("Roadmap", back_populates="stages")


class SavedGuidance(Base):
    __tablename__ = "saved_guidance"
    __table_args__ = (UniqueConstraint("user_id", "item_type", "item_id", name="uq_user_saved_item"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    item_type = Column(String(30), nullable=False)  # 'career' | 'college' | 'course'
    item_id = Column(String(120), nullable=False)
    notes = Column(String(255), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    role = Column(String(20), nullable=False)  # 'user' | 'assistant'
    content = Column(Text, nullable=False)
    provider = Column(String(80), default="gemini-fallback", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    category = Column(String(40), default="query", nullable=False)  # query | complaint | feedback
    subject = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    status = Column(String(30), default="open", nullable=False)  # open | in_progress | resolved
    admin_reply = Column(Text, default="", nullable=False)
    replied_by = Column(String(120), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_user_id = Column(Integer, nullable=True)
    actor_email = Column(String(180), default="anonymous", nullable=False)
    action = Column(String(80), index=True, nullable=False)
    resource = Column(String(120), nullable=False)
    details_json = Column(Text, default="{}", nullable=False)
    ip_address = Column(String(64), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class EntranceExam(Base):
    __tablename__ = "entrance_exams"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(120), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False)
    short_name = Column(String(80), index=True, nullable=False)
    category = Column(String(60), index=True, nullable=False)  # Engineering | Medical | Management | Law | General UG | University
    stage_level = Column(String(40), default="after_12th", nullable=False)  # after_12th | after_12th_and_pg | postgraduate
    conducting_body = Column(String(180), nullable=False)
    eligible_streams_json = Column(Text, default="[]", nullable=False)
    min_12th_pct = Column(Float, default=50.0, nullable=False)
    exam_mode = Column(String(120), nullable=False)
    exam_frequency = Column(String(120), nullable=False)
    typical_window = Column(String(180), nullable=False)
    application_deadline_iso = Column(String(20), nullable=True)
    exam_date_iso = Column(String(20), nullable=True)
    syllabus_summary = Column(Text, default="", nullable=False)
    application_fee_info = Column(String(200), default="", nullable=False)
    application_procedure = Column(Text, nullable=True)
    required_documents_json = Column(Text, nullable=True)
    official_url = Column(String(300), default="", nullable=False)
    registration_url = Column(String(300), default="", nullable=False)
    verification_status = Column(String(40), default="verified", nullable=False)
    source_reference = Column(String(220), default="", nullable=False)
    verified_at = Column(String(40), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Scholarship(Base):
    __tablename__ = "scholarships"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(120), unique=True, index=True, nullable=False)
    title = Column(String(240), nullable=False)
    provider = Column(String(180), nullable=False)
    category = Column(String(80), index=True, nullable=False)
    eligible_streams_json = Column(Text, default="[]", nullable=False)
    min_marks_pct = Column(Float, default=50.0, nullable=False)
    max_family_income_lpa = Column(Float, default=0.0, nullable=False)  # 0 means no family income cap
    award_amount_display = Column(String(200), nullable=False)
    annual_benefit_lakh = Column(Float, default=0.25, nullable=False)
    renewal_criteria = Column(Text, default="", nullable=False)
    required_documents_json = Column(Text, default="[]", nullable=False)
    application_window = Column(String(200), default="", nullable=False)
    deadline_iso = Column(String(20), nullable=True)
    official_url = Column(String(300), default="", nullable=False)
    verification_status = Column(String(40), default="verified", nullable=False)
    source_reference = Column(String(220), default="", nullable=False)
    verified_at = Column(String(40), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ApplicationTrackerItem(Base):
    __tablename__ = "application_tracker_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    item_type = Column(String(30), nullable=False)  # 'college' | 'exam' | 'scholarship'
    reference_slug = Column(String(140), default="", nullable=False)
    title = Column(String(240), nullable=False)
    status = Column(String(40), default="shortlisted", nullable=False)  # shortlisted | preparing | applied | admitted_awarded | archived
    deadline_date = Column(String(180), default="", nullable=False)
    priority = Column(String(20), default="medium", nullable=False)  # high | medium | low
    official_url = Column(String(300), default="", nullable=False)
    notes = Column(Text, default="", nullable=False)
    checklist_json = Column(Text, default="[]", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class StudentEvaluationFeedback(Base):
    __tablename__ = "student_evaluation_feedback"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    target_type = Column(String(40), default="platform", nullable=False)  # prediction | counselor | roadmap | platform
    target_id = Column(String(80), default="", nullable=False)
    rating = Column(Integer, nullable=False)  # 1..5
    helpful_accuracy = Column(String(40), default="accurate", nullable=False)  # accurate | partially_accurate | needs_improvement
    outcome_status = Column(String(40), default="exploring", nullable=False)  # exploring | shortlisting | applied | enrolled
    comment = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ProjectOpportunity(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(120), unique=True, index=True, nullable=False)
    title = Column(String(220), nullable=False)
    domain = Column(String(80), index=True, nullable=False)
    career_slug = Column(String(80), index=True, nullable=False)
    level = Column(String(30), index=True, nullable=False)  # Beginner | Intermediate | Advanced
    objective = Column(Text, nullable=False)
    required_skills_json = Column(Text, default="[]", nullable=False)
    tech_stack_json = Column(Text, default="[]", nullable=False)
    implementation_steps_json = Column(Text, default="[]", nullable=False)
    resources_json = Column(Text, default="[]", nullable=False)
    estimated_duration = Column(String(60), default="2-3 Weeks", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class StudentProjectProgress(Base):
    __tablename__ = "student_project_progress"
    __table_args__ = (UniqueConstraint("user_id", "project_id", name="uq_user_project_progress"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), index=True, nullable=False)
    status = Column(String(30), default="saved", nullable=False)  # saved | in_progress | completed
    github_url = Column(String(300), default="", nullable=False)
    notes = Column(Text, default="", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class InternshipOpportunity(Base):
    __tablename__ = "internships"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(120), unique=True, index=True, nullable=False)
    title = Column(String(240), nullable=False)
    organization = Column(String(180), nullable=False)
    domain = Column(String(80), index=True, nullable=False)
    career_slug = Column(String(80), index=True, nullable=False)
    location = Column(String(120), default="India / National Portal", nullable=False)
    mode = Column(String(40), default="Online Portal", nullable=False)
    duration = Column(String(80), default="Check portal listing", nullable=False)
    eligibility_summary = Column(Text, default="", nullable=False)
    skills_json = Column(Text, default="[]", nullable=False)
    stipend_or_type = Column(String(140), default="Check official listing", nullable=False)
    application_url = Column(String(300), default="", nullable=False)
    source_reference = Column(String(220), default="", nullable=False)
    verification_status = Column(String(40), default="unverified", nullable=False)  # verified | unverified | expired
    expires_at = Column(String(40), default="", nullable=False)
    verified_at = Column(String(40), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class StudentInternshipTracker(Base):
    __tablename__ = "student_internship_tracker"
    __table_args__ = (UniqueConstraint("user_id", "internship_id", name="uq_user_internship_tracker"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    internship_id = Column(Integer, ForeignKey("internships.id", ondelete="CASCADE"), index=True, nullable=False)
    status = Column(String(30), default="saved", nullable=False)  # saved | preparing | applied | shortlisted | closed
    notes = Column(Text, default="", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class StudentResume(Base):
    __tablename__ = "student_resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    version_name = Column(String(120), default="Primary ATS Resume", nullable=False)
    target_role = Column(String(140), default="", nullable=False)
    full_name = Column(String(120), nullable=False)
    email = Column(String(180), nullable=False)
    phone = Column(String(40), default="", nullable=False)
    location = Column(String(120), default="", nullable=False)
    linkedin_url = Column(String(240), default="", nullable=False)
    github_url = Column(String(240), default="", nullable=False)
    summary = Column(Text, default="", nullable=False)
    education_json = Column(Text, default="[]", nullable=False)
    skills_json = Column(Text, default="[]", nullable=False)
    projects_json = Column(Text, default="[]", nullable=False)
    certifications_json = Column(Text, default="[]", nullable=False)
    experience_json = Column(Text, default="[]", nullable=False)
    is_default = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class MockInterviewSession(Base):
    __tablename__ = "mock_interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    career_slug = Column(String(80), nullable=False)
    course_or_domain = Column(String(140), nullable=False)
    interview_type = Column(String(30), default="technical", nullable=False)  # technical | hr | project
    resume_id = Column(Integer, ForeignKey("student_resumes.id", ondelete="SET NULL"), nullable=True)
    questions_json = Column(Text, default="[]", nullable=False)
    answers_json = Column(Text, default="[]", nullable=False)
    feedback_json = Column(Text, default="{}", nullable=False)
    overall_score = Column(Float, default=0.0, nullable=False)
    provider = Column(String(80), default="gemini-grounded-fallback", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)


class ReminderPreference(Base):
    __tablename__ = "reminder_preferences"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    enabled = Column(Boolean, default=True, nullable=False)
    lead_days_json = Column(Text, default="[30, 14, 7, 3, 1]", nullable=False)
    timezone = Column(String(80), default="Asia/Kolkata", nullable=False)
    include_exams = Column(Boolean, default=True, nullable=False)
    include_scholarships = Column(Boolean, default=True, nullable=False)
    include_applications = Column(Boolean, default=True, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class DeadlineNotification(Base):
    __tablename__ = "deadline_notifications"
    __table_args__ = (UniqueConstraint("user_id", "dedupe_key", name="uq_user_deadline_dedupe"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    source_type = Column(String(30), nullable=False)  # application | exam | scholarship
    source_id = Column(String(120), nullable=False)
    title = Column(String(240), nullable=False)
    deadline_iso = Column(String(40), default="", nullable=False)
    deadline_display = Column(String(180), default="", nullable=False)
    trigger_window_days = Column(Integer, default=0, nullable=False)
    dedupe_key = Column(String(180), nullable=False)
    channel = Column(String(30), default="in_app", nullable=False)
    status = Column(String(30), default="unread", nullable=False)  # unread | read | expired | completed
    message = Column(Text, default="", nullable=False)
    official_url = Column(String(300), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    read_at = Column(DateTime(timezone=True), nullable=True)


class RevokedToken(Base):
    __tablename__ = "revoked_tokens"

    id = Column(Integer, primary_key=True, index=True)
    jti = Column(String(64), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class RateLimitBucket(Base):
    __tablename__ = "rate_limit_buckets"

    bucket_key = Column(String(180), primary_key=True)
    window_start = Column(Float, nullable=False)
    request_count = Column(Integer, default=0, nullable=False)
    blocked_until = Column(Float, default=0.0, server_default="0", nullable=False)
    updated_at = Column(Float, nullable=False)
