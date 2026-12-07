import json
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session
from ..data.careers_and_courses import ACADEMIC_STREAMS, CAREER_DOMAINS
from ..database import get_db
from ..ml.random_forest import get_model_bundle, predict_careers
from ..models import (
    College,
    CourseItem,
    EntranceExam,
    InternshipOpportunity,
    PredictionRecord,
    ProjectOpportunity,
    Scholarship,
    StudentProfile,
    User,
)
from ..schemas import ChatMessageRequest, FeePlanRequest, PredictRequest
from ..security import check_rate_limit, get_client_ip, get_current_user
from ..services.gemini_advisor import explain_prediction, generate_counselor_reply

router = APIRouter(prefix="/api/catalog", tags=["Catalog & Colleges"])


_PLACEHOLDER_TRUST_TOKENS = ("verify", "tbd", "n/a", "not listed", "check official")


def _field_trust_status(raw_value: str | None, verification_status: str) -> str:
    txt = (raw_value or "").strip()
    if not txt:
        return "unknown"
    low = txt.lower()
    if any(tok in low for tok in _PLACEHOLDER_TRUST_TOKENS):
        return "unverified"
    return "verified" if verification_status == "verified" else "unverified"


def _college_dict(c: College) -> dict:
    fee_status = _field_trust_status(c.annual_fee_inr, c.verification_status)
    high_status = _field_trust_status(c.highest_ctc, c.verification_status)
    avg_status = _field_trust_status(c.avg_ctc, c.verification_status)
    if high_status == "unknown" and avg_status == "unknown":
        placement_status = "unknown"
    elif high_status == "verified" and avg_status == "verified":
        placement_status = "verified"
    else:
        placement_status = "unverified"
    website_val = getattr(c, "website_url", "") or ""
    website_status = "unknown" if not website_val.strip() else ("verified" if c.verification_status == "verified" else "unverified")
    return {
        "id": c.id,
        "slug": c.slug,
        "name": c.name,
        "short_name": c.short_name,
        "institution_type": c.institution_type,
        "state": c.state,
        "city": c.city,
        "nirf_rank": c.nirf_rank,
        "ranking_year": getattr(c, "ranking_year", None),
        "naac_grade": c.naac_grade,
        "courses": json.loads(c.courses_json or "[]"),
        "entrance_exams": json.loads(c.entrance_exams_json or "[]"),
        "eligibility_summary": c.eligibility_summary,
        "annual_fee_inr": c.annual_fee_inr,
        "fee_numeric_lakh": c.fee_numeric_lakh,
        "fee_status": fee_status,
        "highest_ctc": c.highest_ctc,
        "avg_ctc": c.avg_ctc,
        "placement_status": placement_status,
        "verification_status": c.verification_status,
        "source_reference": c.source_reference,
        "website_url": website_val,
        "website_status": website_status,
        "admissions_url": getattr(c, "admissions_url", "") or "",
        "contact_info": getattr(c, "contact_info", "") or "",
        "hostel_info": getattr(c, "hostel_info", None) or None,
        "scholarship_notes": getattr(c, "scholarship_notes", None) or None,
        "campus_facilities": getattr(c, "campus_facilities", None) or None,
        "verified_at": getattr(c, "verified_at", "") or "",
        "is_featured_premier": c.is_featured_premier,
    }


@router.get("/model-info")
def model_info():
    _, metadata = get_model_bundle()
    return {"model": metadata}


@router.get("/careers")
def list_careers():
    return {"careers": CAREER_DOMAINS, "streams": ACADEMIC_STREAMS}


def _course_dict(c: CourseItem) -> dict:
    return {
        "id": c.id,
        "slug": c.slug,
        "title": c.title,
        "provider": c.provider,
        "domain": c.domain,
        "level": c.level,
        "duration": c.duration,
        "skills": json.loads(c.skills_json or "[]"),
        "subjects": json.loads(getattr(c, "subjects_json", "[]") or "[]"),
        "eligibility_summary": getattr(c, "eligibility_summary", "") or "Unverified — check provider portal",
        "min_marks_pct": float(getattr(c, "min_marks_pct", 0.0) or 0.0),
        "entrance_exams": json.loads(getattr(c, "entrance_exams_json", "[]") or "[]"),
        "fee_info": getattr(c, "fee_info", "") or "Unverified — verify fee on provider portal",
        "career_outcomes": json.loads(getattr(c, "career_outcomes_json", "[]") or "[]"),
        "higher_study_options": json.loads(getattr(c, "higher_study_options_json", "[]") or "[]"),
        "career_slug": c.career_slug,
        "url": c.url,
        "verification_status": getattr(c, "verification_status", "unverified") or "unverified",
        "source_reference": getattr(c, "source_reference", "") or "",
        "verified_at": getattr(c, "verified_at", "") or "",
    }


@router.get("/courses")
def list_courses(
    q: str = "",
    domain: str = "all",
    career: str = "",
    skill: str = "",
    db: Session = Depends(get_db),
):
    query = db.query(CourseItem)
    if domain and domain != "all":
        query = query.filter(func.lower(CourseItem.domain) == domain.lower())
    if q.strip():
        like = f"%{q.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(CourseItem.title).like(like),
                func.lower(CourseItem.provider).like(like),
                func.lower(CourseItem.skills_json).like(like),
                func.lower(CourseItem.subjects_json).like(like),
            )
        )
    items = [_course_dict(c) for c in query.all()]
    career_needle = career.strip().lower()
    skill_needle = skill.strip().lower()
    if career_needle or skill_needle:
        def _course_rank(item: dict) -> tuple:
            c_match = (
                career_needle
                and (
                    career_needle == item["career_slug"].lower()
                    or career_needle.replace("-", " ") in item["title"].lower()
                    or career_needle.replace("-", " ") in item["domain"].lower()
                )
            )
            s_match = skill_needle and (
                any(skill_needle in sk.lower() for sk in item["skills"])
                or skill_needle in item["title"].lower()
            )
            item["career_aligned"] = bool(c_match or s_match)
            return (not c_match, not s_match, item["verification_status"] != "verified", item["id"])

        items.sort(key=_course_rank)
    return {"courses": items}


@router.get("/courses/compare")
def compare_courses(ids: str = Query(..., description="Comma-separated course IDs (up to 4)"), db: Session = Depends(get_db)):
    id_list = [int(x) for x in ids.split(",") if x.strip().isdigit()][:4]
    if not id_list:
        return {"courses": []}
    rows = db.query(CourseItem).filter(CourseItem.id.in_(id_list)).all()
    by_id = {c.id: _course_dict(c) for c in rows}
    return {"courses": [by_id[i] for i in id_list if i in by_id]}


@router.get("/colleges/stats")
def college_stats(db: Session = Depends(get_db)):
    total = db.query(College).count()
    by_type_rows = db.query(College.institution_type, func.count(College.id)).group_by(College.institution_type).all()
    states = [r[0] for r in db.query(College.state).distinct().order_by(College.state.asc()).all()]
    verified_count = db.query(College).filter(College.verification_status == "verified").count()
    return {
        "total": total,
        "by_type": {t: cnt for t, cnt in by_type_rows},
        "states_count": len(states),
        "states": states,
        "verified_count": verified_count,
    }


@router.get("/colleges")
def list_colleges(
    q: str = "",
    institution_type: str = "all",
    state: str = "all",
    course: str = "all",
    verification: str = "all",
    max_fee: float | None = None,
    sort: str = Query("default", pattern="^(default|nirf|alphabetical|fee_low)$"),
    page: int = Query(1, ge=1),
    limit: int = Query(24, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(College)

    if institution_type and institution_type != "all":
        query = query.filter(func.lower(College.institution_type) == institution_type.lower())
    if state and state != "all":
        query = query.filter(func.lower(College.state) == state.lower())
    if course and course != "all":
        query = query.filter(func.lower(College.courses_json).like(f"%{course.lower()}%"))
    if verification and verification != "all":
        query = query.filter(func.lower(College.verification_status) == verification.lower())
    if max_fee is not None:
        query = query.filter(College.fee_numeric_lakh <= max_fee)
    if q.strip():
        like = f"%{q.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(College.name).like(like),
                func.lower(College.short_name).like(like),
                func.lower(College.city).like(like),
                func.lower(College.state).like(like),
                func.lower(College.courses_json).like(like),
                func.lower(College.entrance_exams_json).like(like),
            )
        )

    total = query.count()
    if sort == "nirf":
        order_clauses = (case((College.nirf_rank.is_(None), 1), else_=0), College.nirf_rank.asc(), College.id.asc())
    elif sort == "alphabetical":
        order_clauses = (College.name.asc(), College.id.asc())
    elif sort == "fee_low":
        order_clauses = (case((College.fee_numeric_lakh <= 0, 1), else_=0), College.fee_numeric_lakh.asc(), College.id.asc())
    else:
        # Prioritize featured institutions, then verified institutional records by default
        type_priority = case(
            (College.is_featured_premier.is_(True), 0),
            (College.institution_type == "Deemed", 1),
            (College.institution_type == "Private", 2),
            (College.institution_type == "Autonomous", 3),
            else_=4,
        )
        ver_priority = case((College.verification_status == "verified", 0), else_=1)
        order_clauses = (type_priority, ver_priority, College.id.asc())

    rows = (
        query.order_by(*order_clauses)
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "colleges": [_college_dict(c) for c in rows],
    }


@router.get("/colleges/compare")
def compare_colleges(ids: str = "", db: Session = Depends(get_db)):
    id_list = [int(x) for x in ids.split(",") if x.strip().isdigit()][:4]
    if not id_list:
        rows = (
            db.query(College)
            .order_by(case((College.is_featured_premier.is_(True), 0), else_=1), College.id.asc())
            .limit(3)
            .all()
        )
    else:
        rows = db.query(College).filter(College.id.in_(id_list)).all()
    return {"colleges": [_college_dict(c) for c in rows]}


_CAREER_COURSE_KEYWORDS: dict[str, list[str]] = {
    "ai-ml-engineer": ["ai", "artificial intelligence", "machine learning", "cse", "computer science", "data science", "b.tech"],
    "data-scientist": ["data science", "statistics", "analytics", "ai", "cse", "computer science", "b.sc"],
    "software-developer": ["cse", "computer science", "software", "information technology", "it", "bca", "mca", "b.tech"],
    "cloud-engineer": ["cloud", "cse", "information technology", "it", "computer science", "b.tech"],
    "cybersecurity-specialist": ["cyber", "security", "network", "cse", "information technology", "it", "b.tech"],
    "data-analyst": ["data", "analytics", "statistics", "bca", "bba", "b.com", "economics", "b.sc"],
    "business-analyst": ["bba", "mba", "business", "management", "analytics", "commerce", "economics"],
    "finance-professional": ["b.com", "finance", "commerce", "bba", "mba", "economics", "accounting"],
    "mechanical-engineer": ["mechanical", "mech", "robotics", "mechatronics", "automotive", "manufacturing"],
    "electronics-engineer": ["ece", "electronics", "eee", "electrical", "vlsi", "embedded", "communication"],
    "civil-engineer": ["civil", "structural", "architecture", "b.arch", "construction"],
    "healthcare-professional": ["mbbs", "bds", "b.pharm", "pharmacy", "nursing", "biotech", "medical", "allied health", "life science"],
}

_CAREER_TITLE_TO_SLUG = {d["title"].lower(): d["slug"] for d in CAREER_DOMAINS}
_CAREER_SLUG_SET = {d["slug"] for d in CAREER_DOMAINS}
_PLACEHOLDER_MARKERS = ("verify", "tbd", "n/a", "not listed", "check official")


def _is_verified_fee(c: College) -> bool:
    fee_str = (c.annual_fee_inr or "").strip().lower()
    return bool(fee_str) and not any(m in fee_str for m in _PLACEHOLDER_MARKERS) and (c.fee_numeric_lakh or 0.0) > 0


def _resolve_career_slug(latest_pred: PredictionRecord | None, profile: StudentProfile | None, stream: str) -> tuple[str, str]:
    if latest_pred and latest_pred.predicted_career:
        title = latest_pred.predicted_career
        low = title.lower()
        if low in _CAREER_TITLE_TO_SLUG:
            return _CAREER_TITLE_TO_SLUG[low], title
        for slug_candidate in _CAREER_SLUG_SET:
            if slug_candidate.replace("-", " ") in low:
                return slug_candidate, title
    if profile:
        prefs = json.loads(profile.career_preferences_json or "[]")
        for pref in prefs:
            p_low = str(pref).lower()
            if p_low in _CAREER_TITLE_TO_SLUG:
                return _CAREER_TITLE_TO_SLUG[p_low], str(pref)
    if stream == "BiPC":
        return "healthcare-professional", "Healthcare Professional"
    if stream in ("MEC", "CEC"):
        return "finance-professional", "Finance Professional"
    return "software-developer", "Software Developer"


def _parse_nirf_num(nirf_rank: str) -> int:
    digits = "".join(ch for ch in (nirf_rank or "") if ch.isdigit())
    return int(digits) if digits else 9999


def score_colleges_for_student(
    db: Session,
    profile: StudentProfile | None,
    latest_pred: PredictionRecord | None,
    limit: int = 12,
) -> tuple[list[dict], str]:
    preferred_locs = [str(s).lower() for s in json.loads(profile.preferred_locations_json or "[]")] if profile else []
    interests = [str(s).lower() for s in json.loads(profile.interests_json or "[]")] if profile else []
    budget = float(profile.budget_lpa_max) if profile else 4.0
    stream = (profile.stream if profile else "MPC") or "MPC"
    grade_level = (profile.grade_level if profile else "12th") or "12th"
    higher_ed = (profile.higher_ed_preference if profile else "") or ""
    effective_marks = (
        float(profile.tenth_marks if grade_level.lower() == "10th" else profile.twelfth_marks)
        if profile
        else None
    )
    is_class10 = grade_level.lower() == "10th"

    career_slug, target_career = _resolve_career_slug(latest_pred, profile, stream)
    career_keywords = _CAREER_COURSE_KEYWORDS.get(career_slug, ["b.tech", "b.sc", "bba"])

    is_bipc_track = stream == "BiPC" or career_slug == "healthcare-professional"
    is_commerce_track = stream in ("MEC", "CEC") or career_slug in ("finance-professional", "business-analyst")
    is_pg_intent = grade_level.lower() in ("graduate", "postgraduate") or any(
        tok in higher_ed.lower() for tok in ("master", "m.tech", "mba", "ms", "pg", "md")
    )

    verified_colleges = db.query(College).filter(College.verification_status == "verified").all()
    candidates = list(verified_colleges)

    def _evaluate(pool: list[College]) -> list[dict]:
        items = []
        for c in pool:
            score = 45
            reasons: list[str] = []
            courses_str = c.courses_json.lower()

            course_hits = [kw for kw in career_keywords if kw in courses_str]
            if course_hits:
                score += 20 + min(16, len(course_hits) * 4)
                reasons.append(f"Aligns with {target_career} ({', '.join(course_hits[:2]).upper()})")
            else:
                score -= 18

            if is_bipc_track:
                med_hits = any(k in courses_str for k in ("mbbs", "bds", "b.pharm", "pharmacy", "nursing", "biotech", "medical", "life science"))
                pure_eng = ("b.tech" in courses_str or "engineering" in courses_str) and not med_hits
                if med_hits:
                    score += 20
                    reasons.append("Matches BiPC / Healthcare degree track")
                elif pure_eng:
                    score -= 26
            elif is_commerce_track:
                comm_hits = any(k in courses_str for k in ("b.com", "bba", "mba", "finance", "commerce", "economics", "management"))
                pure_eng = ("b.tech" in courses_str or "mechanical" in courses_str or "civil" in courses_str) and not comm_hits
                if comm_hits:
                    score += 18
                    reasons.append("Matches Commerce / Business / Finance pathway")
                elif pure_eng:
                    score -= 22

            if is_pg_intent and any(k in courses_str for k in ("m.tech", "mba", "mca", "m.sc", "pg", "md")):
                score += 8
                reasons.append(f"Supports postgraduate preference ({higher_ed or grade_level})")

            if preferred_locs and c.state.lower() in preferred_locs:
                score += 12
                reasons.append(f"Matches preferred state ({c.state})")

            if interests and any(intr in courses_str for intr in interests if len(intr) >= 3):
                score += 5
                reasons.append("Matches stated academic interests")

            fee_verified = _is_verified_fee(c)
            if fee_verified:
                if c.fee_numeric_lakh <= budget:
                    score += 10
                    reasons.append(f"Within ₹{budget:.1f}L/yr budget (verified ₹{c.fee_numeric_lakh:.1f}L)")
                else:
                    score -= 6
                    reasons.append(f"Verified fee (₹{c.fee_numeric_lakh:.1f}L/yr) exceeds ₹{budget:.1f}L budget")
            else:
                reasons.append("Fee unverified — confirm on official portal")

            if c.verification_status == "verified":
                score += 5
            if c.nirf_rank and c.nirf_rank.lower() not in ("not ranked", "not listed", ""):
                score += 4
                reasons.append(f"NIRF {c.nirf_rank}")

            elig_txt = (c.eligibility_summary or "").strip()
            name_low = (c.name or "").lower()
            is_tier1_national = any(tok in name_low for tok in ("indian institute of technology", "national institute of technology", "bits ", "all india institute of medical"))
            eligibility_fit = "verify"
            eligibility_hint = "Verify cutoff and stream prerequisites on official institutional portal."
            if is_class10:
                eligibility_fit = "exploratory"
                eligibility_hint = "Class 10 exploratory preview — verify Class 12 & entrance prerequisites."
                reasons.append("Exploratory preview for Class 10")
            elif effective_marks is not None and effective_marks < 60.0:
                if is_tier1_national or "75%" in elig_txt or "60%" in elig_txt:
                    score -= 18
                    eligibility_fit = "aspirational"
                    eligibility_hint = f"Aspirational — typical admission benchmarks exceed current marks ({effective_marks:.1f}%); check improvement/state norms."
                    reasons.append(f"Aspirational cutoff (marks {effective_marks:.1f}%)")
                else:
                    eligibility_fit = "exploratory"
                    eligibility_hint = f"Exploratory option — confirm state/AICTE minimum marks ({effective_marks:.1f}% current) on official portal."
                    reasons.append("Confirm exact marks eligibility on portal")
            elif not elig_txt or any(t in elig_txt.lower() for t in _PLACEHOLDER_MARKERS):
                eligibility_fit = "verify"
                reasons.append("Eligibility unverified — confirm cutoffs on official portal")
            else:
                eligibility_fit = "eligible"
                eligibility_hint = f"Appears aligned with guideline ({elig_txt[:70]}); verify entrance rank."
                reasons.append(f"Eligibility: {elig_txt[:70]}")

            # Only award minor partner boost when institutional offerings match student's actual domain
            if c.is_featured_premier and course_hits and not is_bipc_track and not is_commerce_track:
                score += 4
                reasons.append("Verified Featured Institution")

            d = _college_dict(c)
            d["_raw_score"] = score
            d["_nirf_num"] = _parse_nirf_num(c.nirf_rank)
            d["recommendation_score"] = max(20, min(99, score))
            d["match_reasons"] = reasons[:4]
            d["budget_verified"] = fee_verified
            d["eligibility_fit"] = eligibility_fit
            d["eligibility_hint"] = eligibility_hint
            d["explanation"] = "; ".join(reasons) or "Institutional catalog entry — verify exact cutoff and program fit."
            items.append(d)
        return items

    scored = _evaluate(candidates)
    strong_verified = [x for x in scored if x["recommendation_score"] >= 60]
    if len(strong_verified) < 6:
        extra_colleges = db.query(College).filter(College.verification_status != "verified").all()
        if extra_colleges:
            scored.extend(_evaluate(extra_colleges))

    scored.sort(key=lambda x: (-x["_raw_score"], x["_nirf_num"], x["verification_status"] != "verified", x["id"]))
    for row in scored:
        row.pop("_raw_score", None)
        row.pop("_nirf_num", None)
    return scored[:limit], target_career


@router.get("/colleges/recommend")
def recommend_colleges(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    latest_pred = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.id.desc())
        .first()
    )
    recs, target_career = score_colleges_for_student(db, profile, latest_pred, limit=12)
    return {"recommended_colleges": recs, "target_career": target_career}


@router.post("/predict-preview")
async def predict_preview(payload: PredictRequest, request: Request):
    ip = get_client_ip(request)
    check_rate_limit(f"predict_preview:{ip}", max_requests=25, window_seconds=60)
    feature_input = payload.model_dump()
    rf_result = predict_careers(feature_input)
    gemini_text = ""
    gemini_provider = "disabled"
    if payload.include_gemini_explanation:
        ai_profile = {k: v for k, v in feature_input.items() if k not in ("name", "email", "username", "user_id")}
        gemini_text, gemini_provider = await explain_prediction(ai_profile, rf_result)
    return {
        "prediction": {
            "id": 0,
            "model_version": rf_result["model_metadata"]["model_version"],
            "predicted_career": rf_result["predicted_career"],
            "top_recommendations": rf_result["top_recommendations"],
            "probabilities": rf_result["probabilities"],
            "readiness_score": rf_result["readiness_score"],
            "gemini_explanation": gemini_text,
        },
        "all_ranked": rf_result["all_ranked"],
        "model_metadata": rf_result["model_metadata"],
        "gemini_provider": gemini_provider,
        "confidence_tier": rf_result.get("confidence_tier"),
        "uncertainty_warning": rf_result.get("uncertainty_warning", ""),
        "stream_supported": rf_result.get("stream_supported", True),
        "model_honesty_disclosure": rf_result.get("model_honesty_disclosure", ""),
    }


@router.post("/counselor-preview")
async def counselor_preview(payload: ChatMessageRequest, request: Request):
    ip = get_client_ip(request)
    check_rate_limit(f"counselor_preview:{ip}", max_requests=25, window_seconds=60)
    reply_text, provider = await generate_counselor_reply(
        message=payload.message.strip(),
        profile={"grade_level": "12th (Guest Preview)", "stream": "MPC", "twelfth_marks": "N/A", "budget_lpa_max": 4.0},
        latest_prediction=None,
        history=[],
    )
    return {
        "reply": {
            "id": f"preview-{hash(payload.message)}",
            "role": "assistant",
            "content": reply_text,
            "provider": provider,
        }
    }


def _exam_dict(ex: EntranceExam) -> dict:
    return {
        "id": ex.id,
        "slug": ex.slug,
        "name": ex.name,
        "short_name": ex.short_name,
        "category": ex.category,
        "stage_level": getattr(ex, "stage_level", "after_12th") or "after_12th",
        "conducting_body": ex.conducting_body,
        "eligible_streams": json.loads(ex.eligible_streams_json or "[]"),
        "min_12th_pct": ex.min_12th_pct,
        "exam_mode": ex.exam_mode,
        "exam_frequency": ex.exam_frequency,
        "typical_window": ex.typical_window,
        "application_deadline_iso": getattr(ex, "application_deadline_iso", None),
        "exam_date_iso": getattr(ex, "exam_date_iso", None),
        "syllabus_summary": ex.syllabus_summary,
        "application_fee_info": ex.application_fee_info,
        "application_procedure": getattr(ex, "application_procedure", None) or None,
        "required_documents": json.loads(getattr(ex, "required_documents_json", None) or "[]"),
        "official_url": ex.official_url,
        "registration_url": ex.registration_url,
        "verification_status": ex.verification_status,
        "source_reference": ex.source_reference,
        "verified_at": ex.verified_at,
    }


def _scholarship_dict(sc: Scholarship) -> dict:
    return {
        "id": sc.id,
        "slug": sc.slug,
        "title": sc.title,
        "provider": sc.provider,
        "category": sc.category,
        "eligible_streams": json.loads(sc.eligible_streams_json or "[]"),
        "min_marks_pct": sc.min_marks_pct,
        "max_family_income_lpa": sc.max_family_income_lpa,
        "award_amount_display": sc.award_amount_display,
        "annual_benefit_lakh": sc.annual_benefit_lakh,
        "renewal_criteria": sc.renewal_criteria,
        "required_documents": json.loads(sc.required_documents_json or "[]"),
        "application_window": sc.application_window,
        "deadline_iso": getattr(sc, "deadline_iso", None),
        "official_url": sc.official_url,
        "verification_status": sc.verification_status,
        "source_reference": sc.source_reference,
        "verified_at": sc.verified_at,
    }


@router.get("/exams")
def list_entrance_exams(
    q: str = "",
    category: str = "all",
    stream: str = "all",
    stage: str = "all",
    db: Session = Depends(get_db),
):
    rows = db.query(EntranceExam).order_by(EntranceExam.id.asc()).all()
    items = [_exam_dict(r) for r in rows]
    if category and category != "all":
        items = [x for x in items if x["category"].lower() == category.lower()]
    if stream and stream != "all":
        items = [x for x in items if any(stream.lower() == s.lower() for s in x["eligible_streams"])]
    if stage and stage != "all":
        st_low = stage.lower()
        items = [
            x
            for x in items
            if (st_low in ("10th", "12th", "after_12th") and x["stage_level"] in ("after_12th", "after_12th_and_pg"))
            or (st_low in ("undergraduate", "graduate", "postgraduate") and x["stage_level"] in ("postgraduate", "after_12th_and_pg", "after_12th"))
        ]
    if q.strip():
        needle = q.strip().lower()
        items = [
            x
            for x in items
            if needle in x["name"].lower()
            or needle in x["short_name"].lower()
            or needle in x["conducting_body"].lower()
            or needle in x["syllabus_summary"].lower()
        ]
    return {"exams": items, "total": len(items)}


@router.get("/scholarships")
def list_scholarships(
    q: str = "",
    category: str = "all",
    stream: str = "all",
    max_income: float | None = Query(default=None, ge=0.0, le=50.0),
    db: Session = Depends(get_db),
):
    rows = db.query(Scholarship).order_by(Scholarship.id.asc()).all()
    items = [_scholarship_dict(r) for r in rows]
    if category and category != "all":
        items = [x for x in items if x["category"].lower() == category.lower()]
    if stream and stream != "all":
        items = [x for x in items if any(stream.lower() == s.lower() for s in x["eligible_streams"])]
    if max_income is not None:
        items = [
            x
            for x in items
            if x["max_family_income_lpa"] == 0.0 or max_income <= x["max_family_income_lpa"]
        ]
    if q.strip():
        needle = q.strip().lower()
        items = [
            x
            for x in items
            if needle in x["title"].lower()
            or needle in x["provider"].lower()
            or needle in x["award_amount_display"].lower()
        ]
    return {"scholarships": items, "total": len(items)}


@router.post("/fee-plan")
def compute_fee_plan(payload: FeePlanRequest):
    gross_tuition = round(payload.annual_tuition_lakh * payload.duration_years, 2)
    gross_living = round(payload.annual_living_lakh * payload.duration_years, 2)
    gross_total = round(gross_tuition + gross_living, 2)
    total_scholarship_offset = round(min(gross_tuition, payload.annual_scholarship_lakh * payload.duration_years), 2)
    net_total_cost = round(max(0.0, gross_total - total_scholarship_offset), 2)
    loan_principal_lakh = round(max(0.0, net_total_cost - payload.family_contribution_lakh), 2)

    principal_inr = loan_principal_lakh * 100000.0
    months = payload.loan_tenure_years * 12
    monthly_rate = (payload.loan_interest_rate_pct / 100.0) / 12.0
    if principal_inr <= 0 or months <= 0:
        emi_inr = 0.0
        total_loan_repayment_lakh = 0.0
    else:
        factor = (1.0 + monthly_rate) ** months
        emi_inr = principal_inr * monthly_rate * factor / (factor - 1.0)
        total_loan_repayment_lakh = round((emi_inr * months) / 100000.0, 2)

    return {
        "plan": {
            "duration_years": payload.duration_years,
            "gross_tuition_lakh": gross_tuition,
            "gross_living_lakh": gross_living,
            "gross_total_lakh": gross_total,
            "total_scholarship_offset_lakh": total_scholarship_offset,
            "net_total_cost_lakh": net_total_cost,
            "family_contribution_lakh": round(min(net_total_cost, payload.family_contribution_lakh), 2),
            "loan_principal_lakh": loan_principal_lakh,
            "estimated_monthly_emi_inr": round(emi_inr),
            "total_loan_repayment_lakh": total_loan_repayment_lakh,
            "estimated_interest_cost_lakh": round(max(0.0, total_loan_repayment_lakh - loan_principal_lakh), 2),
            "disclaimer": (
                "Planning estimate only. Tuition, hostel charges, CSIS interest subsidies, and bank education loan slabs "
                "must be confirmed directly on official university and bank portals."
            ),
        }
    }


def _project_dict(p: ProjectOpportunity) -> dict:
    return {
        "id": p.id,
        "slug": p.slug,
        "title": p.title,
        "domain": p.domain,
        "career_slug": p.career_slug,
        "level": p.level,
        "objective": p.objective,
        "required_skills": json.loads(p.required_skills_json or "[]"),
        "tech_stack": json.loads(p.tech_stack_json or "[]"),
        "implementation_steps": json.loads(p.implementation_steps_json or "[]"),
        "resources": json.loads(p.resources_json or "[]"),
        "estimated_duration": p.estimated_duration,
    }


def _internship_dict(i: InternshipOpportunity) -> dict:
    return {
        "id": i.id,
        "slug": i.slug,
        "title": i.title,
        "organization": i.organization,
        "domain": i.domain,
        "career_slug": i.career_slug,
        "location": i.location,
        "mode": i.mode,
        "duration": i.duration,
        "eligibility_summary": i.eligibility_summary,
        "skills": json.loads(i.skills_json or "[]"),
        "stipend_or_type": i.stipend_or_type,
        "application_url": i.application_url,
        "source_reference": i.source_reference,
        "verification_status": i.verification_status,
        "expires_at": i.expires_at,
        "verified_at": i.verified_at,
    }


@router.get("/projects")
def list_projects(
    q: str = "",
    domain: str = "all",
    level: str = "all",
    db: Session = Depends(get_db),
):
    rows = db.query(ProjectOpportunity).order_by(ProjectOpportunity.id.asc()).all()
    items = [_project_dict(p) for p in rows]
    if domain and domain != "all":
        items = [x for x in items if x["domain"].lower() == domain.lower()]
    if level and level != "all":
        items = [x for x in items if x["level"].lower() == level.lower()]
    if q.strip():
        needle = q.strip().lower()
        items = [
            x
            for x in items
            if needle in x["title"].lower()
            or needle in x["objective"].lower()
            or any(needle in s.lower() for s in x["required_skills"] + x["tech_stack"])
        ]
    return {"projects": items, "total": len(items)}


@router.get("/internships")
def list_internships(
    q: str = "",
    domain: str = "all",
    status: str = "all",
    db: Session = Depends(get_db),
):
    rows = db.query(InternshipOpportunity).order_by(InternshipOpportunity.id.asc()).all()
    items = [_internship_dict(i) for i in rows]
    if domain and domain != "all":
        items = [x for x in items if x["domain"].lower() == domain.lower()]
    if status and status != "all":
        items = [x for x in items if x["verification_status"].lower() == status.lower()]
    if q.strip():
        needle = q.strip().lower()
        items = [
            x
            for x in items
            if needle in x["title"].lower()
            or needle in x["organization"].lower()
            or needle in x["eligibility_summary"].lower()
            or any(needle in s.lower() for s in x["skills"])
        ]
    return {"internships": items, "total": len(items)}


@router.get("/careers/{slug}")
def get_career_domain_detail(slug: str, db: Session = Depends(get_db)):
    domain = next((d for d in CAREER_DOMAINS if d["slug"] == slug), None)
    if not domain:
        raise HTTPException(status_code=404, detail=f"Career domain '{slug}' not found.")

    domain_streams = {s.lower() for s in domain.get("required_stream", [])}
    keywords = _CAREER_COURSE_KEYWORDS.get(slug, ["b.tech"])

    # 1. Domain-aligned courses
    all_courses = [_course_dict(c) for c in db.query(CourseItem).order_by(CourseItem.id.asc()).all()]
    courses = [
        c
        for c in all_courses
        if c["career_slug"] == slug or c["domain"].lower() == domain["category"].lower()
    ][:8]

    # 2. Domain-aligned colleges (Kalasalingam featured first when relevant; honest trust flags preserved)
    all_colleges = db.query(College).order_by(College.is_featured_premier.desc(), College.id.asc()).all()
    matched_colleges = []
    for col in all_colleges:
        courses_text = (col.courses_json or "").lower()
        if any(kw in courses_text for kw in keywords):
            d = _college_dict(col)
            matched_colleges.append(d)
        if len(matched_colleges) >= 8:
            break

    # 3. Entrance exams matching domain streams or exam names
    exam_tokens = [e.lower().split("(")[0].strip() for e in domain.get("exams", [])]
    all_exams = [_exam_dict(ex) for ex in db.query(EntranceExam).order_by(EntranceExam.id.asc()).all()]
    exams = [
        ex
        for ex in all_exams
        if any(s.lower() in domain_streams for s in ex.get("eligible_streams", []))
        or any(tok and (tok in ex["short_name"].lower() or tok in ex["name"].lower()) for tok in exam_tokens)
    ][:6]

    # 4. Scholarships matching domain streams
    all_sch = [_scholarship_dict(sc) for sc in db.query(Scholarship).order_by(Scholarship.id.asc()).all()]
    scholarships = [
        sc
        for sc in all_sch
        if not sc["eligible_streams"]
        or any(s.lower() in domain_streams or s.lower() == "all" for s in sc["eligible_streams"])
    ][:6]

    # 5. Projects & Internships aligned with domain
    all_proj = [_project_dict(p) for p in db.query(ProjectOpportunity).order_by(ProjectOpportunity.id.asc()).all()]
    projects = [p for p in all_proj if p["career_slug"] == slug or p["domain"].lower() == domain["category"].lower()][:4]

    all_int = [_internship_dict(i) for i in db.query(InternshipOpportunity).order_by(InternshipOpportunity.id.asc()).all()]
    internships = [
        i for i in all_int if i["career_slug"] == slug or i["domain"].lower() == domain["category"].lower()
    ][:4]

    return {
        "career": domain,
        "courses": courses,
        "colleges": matched_colleges,
        "exams": exams,
        "scholarships": scholarships,
        "projects": projects,
        "internships": internships,
    }
