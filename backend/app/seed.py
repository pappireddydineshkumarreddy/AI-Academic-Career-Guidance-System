import json
from sqlalchemy.orm import Session
from .config import get_settings
from .data.careers_and_courses import CAREER_DOMAINS, COURSES_SEED
from .data.colleges_513 import build_513_colleges
from .data.ecosystem_seed import ENTRANCE_EXAMS_SEED, SCHOLARSHIPS_SEED
from .data.phase13_seed import INTERNSHIPS_SEED, PROJECTS_SEED
from .models import (
    ApplicationTrackerItem,
    College,
    CourseItem,
    EntranceExam,
    InternshipOpportunity,
    ProjectOpportunity,
    Scholarship,
    StudentProfile,
    SupportTicket,
    User,
)
from .security import hash_password


def seed_database(db: Session) -> None:
    settings = get_settings()

    # 1. Seed Demo Student ONLY in non-production environments
    demo_student = db.query(User).filter(User.email == "demo@student.edu").first()
    if settings.is_production:
        if demo_student and demo_student.is_active:
            demo_student.is_active = False
    elif not demo_student:
        demo_student = User(
            name="Dinesh Kumar Reddy",
            username="dinesh",
            email="demo@student.edu",
            password_hash=hash_password("demo1234"),
            role="student",
            is_active=True,
        )
        db.add(demo_student)
        db.flush()
        db.add(
            StudentProfile(
                user_id=demo_student.id,
                grade_level="12th",
                tenth_marks=92.0,
                twelfth_marks=90.0,
                stream="MPC",
                math_score=92.0,
                physics_score=88.0,
                chemistry_score=84.0,
                biology_score=55.0,
                cs_score=94.0,
                problem_solving=8.5,
                interests_json=json.dumps(["AI & ML", "Software Development", "Data Science"]),
                career_preferences_json=json.dumps(["AI/ML Engineer", "Software Developer"]),
                higher_ed_preference="B.Tech / Engineering",
                preferred_locations_json=json.dumps(["Tamil Nadu", "Karnataka", "Telangana"]),
                budget_lpa_max=3.5,
                skills_json=json.dumps(["Python", "SQL", "Linear Algebra"]),
                certificates_json=json.dumps([]),
            )
        )
        db.add(
            SupportTicket(
                user_id=demo_student.id,
                category="query",
                subject="KREE & JEE Main eligibility for AI/ML at KARE",
                message="Are external coding certificates mandatory when applying after 12th MPC?",
                status="resolved",
                admin_reply="No, certificates are completely optional after 12th. Your MPC marks and KREE / JEE Main score are sufficient for eligibility.",
                replied_by="admin@guidance.edu",
            )
        )

    # 2. Seed Admin Account (strict env password in production; never seed default password in production)
    admin_user = db.query(User).filter(User.role == "admin").first()
    if not admin_user:
        if settings.is_production:
            bootstrap_pw = settings.ADMIN_BOOTSTRAP_PASSWORD.strip()
            if len(bootstrap_pw) >= 12:
                admin_user = User(
                    name="System Administrator",
                    username="admin",
                    email=settings.ADMIN_BOOTSTRAP_EMAIL.strip().lower(),
                    password_hash=hash_password(bootstrap_pw),
                    role="admin",
                    is_active=True,
                )
                db.add(admin_user)
                db.flush()
                db.add(StudentProfile(user_id=admin_user.id, grade_level="Graduate", tenth_marks=90.0, twelfth_marks=90.0, stream="MPC"))
        else:
            admin_user = User(
                name="System Administrator",
                username="admin",
                email="admin@guidance.edu",
                password_hash=hash_password("admin1234"),
                role="admin",
                is_active=True,
            )
            db.add(admin_user)
            db.flush()
            db.add(
                StudentProfile(
                    user_id=admin_user.id,
                    grade_level="Graduate",
                    tenth_marks=90.0,
                    twelfth_marks=90.0,
                    stream="MPC",
                )
            )

    # 3. Seed 513 Genuine Indian Colleges if empty, or non-destructively backfill verified URLs/names by slug
    seeded_colleges = build_513_colleges()
    college_count = db.query(College).count()
    if college_count == 0:
        for c in seeded_colleges:
            db.add(
                College(
                    slug=c["slug"],
                    name=c["name"],
                    short_name=c["short_name"],
                    institution_type=c["institution_type"],
                    state=c["state"],
                    city=c["city"],
                    nirf_rank=c["nirf_rank"],
                    naac_grade=c["naac_grade"],
                    courses_json=json.dumps(c["courses"]),
                    entrance_exams_json=json.dumps(c["entrance_exams"]),
                    eligibility_summary=c["eligibility_summary"],
                    annual_fee_inr=c["annual_fee_inr"],
                    fee_numeric_lakh=c["fee_numeric_lakh"],
                    highest_ctc=c["highest_ctc"],
                    avg_ctc=c["avg_ctc"],
                    verification_status=c["verification_status"],
                    source_reference=c["source_reference"],
                    website_url=c.get("website_url", ""),
                    admissions_url=c.get("admissions_url", ""),
                    contact_info=c.get("contact_info", ""),
                    verified_at=c.get("verified_at", ""),
                    is_featured_premier=c["is_featured_premier"],
                )
            )
    else:
        existing_by_slug = {row.slug: row for row in db.query(College).all()}
        for c in seeded_colleges:
            row = existing_by_slug.get(c["slug"])
            if row is not None:
                row.name = c["name"]
                row.short_name = c["short_name"]
                row.website_url = c.get("website_url", "")
                row.admissions_url = c.get("admissions_url", "")
                if not row.contact_info and c.get("contact_info"):
                    row.contact_info = c["contact_info"]
                row.verified_at = c.get("verified_at", "")
                row.verification_status = c["verification_status"]
                row.source_reference = c["source_reference"]

    # 4. Seed Courses if empty; backfill honest source transparency & comparison metadata where blank
    career_map = {c["slug"]: c for c in CAREER_DOMAINS}

    def _course_enrichment(career_slug: str, skills: list[str], provider: str) -> dict:
        dom = career_map.get(career_slug)
        subjects = list(dict.fromkeys([*skills, *(dom["core_skills"] if dom else [])]))[:6]
        exams = list(dom["exams"]) if dom else []
        degrees = list(dom["degrees"]) if dom else []
        streams = ", ".join(dom["required_stream"]) if dom else "Open"
        eligibility = (
            f"Stream fit: {streams} (Aligned degree track min {dom['min_12th']}% 12th; verify course prerequisites on provider portal)"
            if dom
            else "Check prerequisites on official provider portal"
        )
        outcomes = (
            [dom["title"], dom["cagr"], f"Career track range: {dom['package_lpa']}"]
            if dom
            else []
        )
        return {
            "subjects_json": json.dumps(subjects),
            "eligibility_summary": eligibility,
            "min_marks_pct": float(dom["min_12th"]) if dom else 0.0,
            "entrance_exams_json": json.dumps(exams),
            "fee_info": f"Unverified — Check audit / certificate fee on {provider}",
            "career_outcomes_json": json.dumps(outcomes),
            "higher_study_options_json": json.dumps(degrees),
        }

    if db.query(CourseItem).count() == 0:
        for item in COURSES_SEED:
            extra = _course_enrichment(item["career_slug"], item["skills"], item["provider"])
            db.add(
                CourseItem(
                    slug=item["slug"],
                    title=item["title"],
                    provider=item["provider"],
                    domain=item["domain"],
                    level=item["level"],
                    duration=item["duration"],
                    skills_json=json.dumps(item["skills"]),
                    career_slug=item["career_slug"],
                    url=item["url"],
                    verification_status="unverified",
                    source_reference=f"{item['provider']} Catalog Listing (Verify syllabus & pricing on provider link)",
                    verified_at="",
                    **extra,
                )
            )
    else:
        for row in db.query(CourseItem).all():
            if not getattr(row, "source_reference", ""):
                row.source_reference = f"{row.provider} Catalog Listing (Verify syllabus & pricing on provider link)"
            if (getattr(row, "subjects_json", "[]") or "[]") == "[]" or (getattr(row, "career_outcomes_json", "[]") or "[]") == "[]":
                skills_list = json.loads(row.skills_json or "[]")
                extra = _course_enrichment(row.career_slug, skills_list, row.provider)
                for k, v in extra.items():
                    setattr(row, k, v)

    # 5. Seed / non-destructively append Verified Entrance Exams by slug
    existing_exams = {ex.slug: ex for ex in db.query(EntranceExam).all()}
    for ex in ENTRANCE_EXAMS_SEED:
        stage_lvl = ex.get("stage_level", "after_12th")
        existing = existing_exams.get(ex["slug"])
        if existing is None:
            db.add(
                EntranceExam(
                    slug=ex["slug"],
                    name=ex["name"],
                    short_name=ex["short_name"],
                    category=ex["category"],
                    stage_level=stage_lvl,
                    conducting_body=ex["conducting_body"],
                    eligible_streams_json=json.dumps(ex["eligible_streams"]),
                    min_12th_pct=ex["min_12th_pct"],
                    exam_mode=ex["exam_mode"],
                    exam_frequency=ex["exam_frequency"],
                    typical_window=ex["typical_window"],
                    syllabus_summary=ex["syllabus_summary"],
                    application_fee_info=ex["application_fee_info"],
                    official_url=ex["official_url"],
                    registration_url=ex["registration_url"],
                    verification_status=ex["verification_status"],
                    source_reference=ex["source_reference"],
                    verified_at=ex["verified_at"],
                )
            )
        else:
            existing.stage_level = stage_lvl

    # 6. Seed Verified Scholarships if empty
    if db.query(Scholarship).count() == 0:
        for sc in SCHOLARSHIPS_SEED:
            db.add(
                Scholarship(
                    slug=sc["slug"],
                    title=sc["title"],
                    provider=sc["provider"],
                    category=sc["category"],
                    eligible_streams_json=json.dumps(sc["eligible_streams"]),
                    min_marks_pct=sc["min_marks_pct"],
                    max_family_income_lpa=sc["max_family_income_lpa"],
                    award_amount_display=sc["award_amount_display"],
                    annual_benefit_lakh=sc["annual_benefit_lakh"],
                    renewal_criteria=sc["renewal_criteria"],
                    required_documents_json=json.dumps(sc["required_documents"]),
                    application_window=sc["application_window"],
                    official_url=sc["official_url"],
                    verification_status=sc["verification_status"],
                    source_reference=sc["source_reference"],
                    verified_at=sc["verified_at"],
                )
            )

    # 7. Seed starter application tracker entries for demo student in non-production
    if not settings.is_production and demo_student:
        if db.query(ApplicationTrackerItem).filter(ApplicationTrackerItem.user_id == demo_student.id).count() == 0:
            db.add_all(
                [
                    ApplicationTrackerItem(
                        user_id=demo_student.id,
                        item_type="exam",
                        reference_slug="jee-main",
                        title="JEE Main (NTA Session Registration)",
                        status="preparing",
                        deadline_date="Verify on NTA Portal",
                        priority="high",
                        official_url="https://jeemain.nta.nic.in/",
                        notes="Core exam for NITs, IIITs, and B.Tech AI & ML admissions.",
                        checklist_json=json.dumps([
                            {"label": "Check NTA Information Bulletin & eligibility", "done": True},
                            {"label": "Keep Class 10/12 marksheet & Aadhaar ready", "done": True},
                            {"label": "Submit online form on jeemain.nta.nic.in", "done": False},
                        ]),
                    ),
                    ApplicationTrackerItem(
                        user_id=demo_student.id,
                        item_type="college",
                        reference_slug="kalasalingam-academy-of-research-and-education-kare",
                        title="Kalasalingam Academy of Research and Education (KARE) — B.Tech CSE (AI & ML)",
                        status="shortlisted",
                        deadline_date="Phase-wise Admissions",
                        priority="high",
                        official_url="https://apply.kalasalingam.ac.in/",
                        notes="Check KREE / JEE Main score slab for Institutional Merit Scholarship.",
                        checklist_json=json.dumps([
                            {"label": "Review official B.Tech fee structure", "done": True},
                            {"label": "Apply via official admissions portal", "done": False},
                        ]),
                    ),
                ]
            )

    # 8. Seed Projects & Official Internship Portals non-destructively by slug
    existing_projects = {p.slug: p for p in db.query(ProjectOpportunity).all()}
    for p in PROJECTS_SEED:
        if p["slug"] not in existing_projects:
            db.add(
                ProjectOpportunity(
                    slug=p["slug"],
                    title=p["title"],
                    domain=p["domain"],
                    career_slug=p["career_slug"],
                    level=p["level"],
                    objective=p["objective"],
                    required_skills_json=json.dumps(p["required_skills"]),
                    tech_stack_json=json.dumps(p["tech_stack"]),
                    implementation_steps_json=json.dumps(p["implementation_steps"]),
                    resources_json=json.dumps(p["resources"]),
                    estimated_duration=p["estimated_duration"],
                )
            )

    existing_internships = {i.slug: i for i in db.query(InternshipOpportunity).all()}
    for item in INTERNSHIPS_SEED:
        if item["slug"] not in existing_internships:
            db.add(
                InternshipOpportunity(
                    slug=item["slug"],
                    title=item["title"],
                    organization=item["organization"],
                    domain=item["domain"],
                    career_slug=item["career_slug"],
                    location=item["location"],
                    mode=item["mode"],
                    duration=item["duration"],
                    eligibility_summary=item["eligibility_summary"],
                    skills_json=json.dumps(item["skills"]),
                    stipend_or_type=item["stipend_or_type"],
                    application_url=item["application_url"],
                    source_reference=item["source_reference"],
                    verification_status=item["verification_status"],
                    expires_at=item["expires_at"],
                    verified_at=item["verified_at"],
                )
            )

    db.commit()
