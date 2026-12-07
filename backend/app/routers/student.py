from datetime import datetime, timezone
import json
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..ml.random_forest import CAREER_BY_SLUG, predict_careers
from ..models import (
    ApplicationTrackerItem,
    ChatMessage,
    College,
    CourseItem,
    DeadlineNotification,
    EntranceExam,
    InternshipOpportunity,
    MockInterviewSession,
    PredictionRecord,
    ProjectOpportunity,
    ReminderPreference,
    Roadmap,
    RoadmapStage,
    SavedGuidance,
    Scholarship,
    StudentEvaluationFeedback,
    StudentInternshipTracker,
    StudentProfile,
    StudentProjectProgress,
    StudentResume,
    SupportTicket,
    User,
)
from ..schemas import (
    ApplicationTrackerCreateRequest,
    ApplicationTrackerUpdateRequest,
    BookmarkToggleRequest,
    ChatMessageRequest,
    InternshipTrackUpsertRequest,
    MockInterviewGenerateRequest,
    MockInterviewSubmitRequest,
    PredictRequest,
    ProfileWizardUpdate,
    ProjectProgressUpsertRequest,
    ReminderPreferencesUpdateRequest,
    RoadmapCreateRequest,
    RoadmapStageToggleRequest,
    StudentEvaluationCreateRequest,
    StudentResumePayload,
    SupportTicketCreateRequest,
)
from ..security import check_rate_limit, get_current_user, record_audit, require_student
from ..services.deadline_reminders import (
    SUPPORTED_TIMEZONES,
    format_preferences,
    get_or_create_preferences,
    sync_student_deadlines,
)
from ..services.gemini_advisor import (
    evaluate_mock_interview,
    explain_prediction,
    generate_counselor_reply,
    generate_mock_interview_questions,
)
from .catalog import _resolve_career_slug, score_colleges_for_student

router = APIRouter(prefix="/api/student", tags=["Student"])


def _profile_to_dict(user: User, p: StudentProfile | None) -> dict:
    if not p:
        return {"user_id": user.id, "name": user.name, "email": user.email, "username": user.username}
    return {
        "user_id": user.id,
        "name": user.name,
        "username": user.username,
        "email": user.email,
        "grade_level": p.grade_level,
        "tenth_marks": p.tenth_marks,
        "twelfth_marks": p.twelfth_marks,
        "stream": p.stream,
        "math_score": p.math_score,
        "physics_score": p.physics_score,
        "chemistry_score": p.chemistry_score,
        "biology_score": p.biology_score,
        "cs_score": p.cs_score,
        "problem_solving": p.problem_solving,
        "interests": json.loads(p.interests_json or "[]"),
        "career_preferences": json.loads(p.career_preferences_json or "[]"),
        "higher_ed_preference": p.higher_ed_preference,
        "preferred_locations": json.loads(p.preferred_locations_json or "[]"),
        "budget_lpa_max": p.budget_lpa_max,
        "skills": json.loads(p.skills_json or "[]"),
        "certificates": json.loads(p.certificates_json or "[]"),
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
    }


def _apply_profile_update(user: User, profile: StudentProfile, payload: ProfileWizardUpdate) -> None:
    if payload.name and payload.name.strip():
        user.name = payload.name.strip()
    profile.grade_level = payload.grade_level
    profile.tenth_marks = payload.tenth_marks
    profile.twelfth_marks = payload.twelfth_marks
    profile.stream = payload.stream
    profile.math_score = payload.math_score
    profile.physics_score = payload.physics_score
    profile.chemistry_score = payload.chemistry_score
    profile.biology_score = payload.biology_score
    profile.cs_score = payload.cs_score
    profile.problem_solving = payload.problem_solving
    profile.interests_json = json.dumps(payload.interests)
    profile.career_preferences_json = json.dumps(payload.career_preferences)
    profile.higher_ed_preference = payload.higher_ed_preference
    profile.preferred_locations_json = json.dumps(payload.preferred_locations)
    profile.budget_lpa_max = payload.budget_lpa_max
    profile.skills_json = json.dumps(payload.skills)
    profile.certificates_json = json.dumps(payload.certificates)


def _format_prediction(rec: PredictionRecord) -> dict:
    return {
        "id": rec.id,
        "model_version": rec.model_version,
        "predicted_career": rec.predicted_career,
        "top_recommendations": json.loads(rec.top_recommendations_json),
        "probabilities": json.loads(rec.probabilities_json),
        "readiness_score": rec.readiness_score,
        "gemini_explanation": rec.gemini_explanation,
        "created_at": rec.created_at.isoformat() if rec.created_at else None,
    }


def _format_roadmap(rm: Roadmap) -> dict:
    stages = [
        {
            "id": s.id,
            "stage_number": s.stage_number,
            "stage_label": s.stage_label,
            "timeframe": s.timeframe,
            "title": s.title,
            "description": s.description,
            "completed": s.completed,
        }
        for s in rm.stages
    ]
    done = sum(1 for s in stages if s["completed"])
    progress = round((done / len(stages)) * 100) if stages else 0
    return {
        "id": rm.id,
        "career_slug": rm.career_slug,
        "career_title": rm.career_title,
        "timeline_summary": rm.timeline_summary,
        "ai_notes": rm.ai_notes,
        "progress_percent": progress,
        "stages": stages,
        "created_at": rm.created_at.isoformat() if rm.created_at else None,
    }


@router.get("/profile")
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return {"profile": _profile_to_dict(current_user, profile)}


@router.put("/profile")
def update_profile(
    payload: ProfileWizardUpdate,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
    _apply_profile_update(current_user, profile, payload)
    db.commit()
    db.refresh(profile)
    record_audit(db, "PROFILE_UPDATE", f"profile:{current_user.id}", actor=current_user, request=request)
    return {"profile": _profile_to_dict(current_user, profile)}


@router.post("/predict", status_code=status.HTTP_201_CREATED)
async def run_prediction(
    payload: PredictRequest,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    check_rate_limit(f"student_predict:{current_user.id}", max_requests=25, window_seconds=60)
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
    _apply_profile_update(current_user, profile, payload)
    db.flush()

    feature_input = payload.model_dump()
    rf_result = predict_careers(feature_input)

    gemini_text = ""
    gemini_provider = "disabled"
    if payload.include_gemini_explanation:
        ai_profile = {k: v for k, v in feature_input.items() if k not in ("name", "email", "username", "user_id")}
        gemini_text, gemini_provider = await explain_prediction(ai_profile, rf_result)

    record = PredictionRecord(
        user_id=current_user.id,
        model_version=rf_result["model_metadata"]["model_version"],
        input_features_json=json.dumps(feature_input),
        predicted_career=rf_result["predicted_career"],
        top_recommendations_json=json.dumps(rf_result["top_recommendations"]),
        probabilities_json=json.dumps(rf_result["probabilities"]),
        readiness_score=rf_result["readiness_score"],
        gemini_explanation=gemini_text,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    record_audit(
        db,
        "ML_CAREER_PREDICT",
        f"prediction:{record.id}",
        actor=current_user,
        details={"predicted_career": record.predicted_career, "model_version": record.model_version},
        request=request,
    )

    return {
        "prediction": _format_prediction(record),
        "all_ranked": rf_result["all_ranked"],
        "model_metadata": rf_result["model_metadata"],
        "gemini_provider": gemini_provider,
        "confidence_tier": rf_result.get("confidence_tier"),
        "uncertainty_warning": rf_result.get("uncertainty_warning", ""),
        "stream_supported": rf_result.get("stream_supported", True),
        "model_honesty_disclosure": rf_result.get("model_honesty_disclosure", ""),
    }


@router.get("/predictions")
def list_predictions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.id.desc())
        .limit(15)
        .all()
    )
    return {"predictions": [_format_prediction(r) for r in rows]}


@router.get("/roadmaps")
def get_roadmaps(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rms = db.query(Roadmap).filter(Roadmap.user_id == current_user.id).order_by(Roadmap.id.desc()).all()
    return {"roadmaps": [_format_roadmap(r) for r in rms]}


@router.post("/roadmaps", status_code=status.HTTP_201_CREATED)
def create_roadmap(
    payload: RoadmapCreateRequest,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    domain = CAREER_BY_SLUG.get(payload.career_slug)
    if not domain:
        raise HTTPException(status_code=404, detail="Career track not found.")

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    grade = profile.grade_level if profile else "12th"
    stream = profile.stream if profile else "MPC"

    rm = Roadmap(
        user_id=current_user.id,
        career_slug=domain["slug"],
        career_title=f"{domain['title']} — 7-Stage Roadmap",
        timeline_summary="From High School to High-Impact Career (7 Stages)",
        ai_notes=f"Calibrated for {grade} ({stream} stream). Complete each stage to unlock placement readiness.",
    )
    db.add(rm)
    db.flush()

    for idx, (label, timeframe, desc) in enumerate(domain["roadmap_7_stages"], start=1):
        db.add(
            RoadmapStage(
                roadmap_id=rm.id,
                stage_number=idx,
                stage_label=f"Stage {idx}",
                timeframe=timeframe,
                title=label,
                description=desc,
                completed=False,
                stage_order=idx,
            )
        )
    db.commit()
    db.refresh(rm)

    record_audit(db, "ROADMAP_CREATE", f"roadmap:{rm.id}", actor=current_user, details={"career": domain["slug"]}, request=request)
    rms = db.query(Roadmap).filter(Roadmap.user_id == current_user.id).order_by(Roadmap.id.desc()).all()
    return {"roadmap": _format_roadmap(rm), "roadmaps": [_format_roadmap(r) for r in rms]}


@router.patch("/roadmaps/stages/{stage_id}")
def toggle_roadmap_stage(
    stage_id: int,
    payload: RoadmapStageToggleRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stage = (
        db.query(RoadmapStage)
        .join(Roadmap, Roadmap.id == RoadmapStage.roadmap_id)
        .filter(RoadmapStage.id == stage_id, Roadmap.user_id == current_user.id)
        .first()
    )
    if not stage:
        raise HTTPException(status_code=404, detail="Roadmap stage not found.")
    stage.completed = payload.completed
    db.commit()
    rms = db.query(Roadmap).filter(Roadmap.user_id == current_user.id).order_by(Roadmap.id.desc()).all()
    return {"roadmaps": [_format_roadmap(r) for r in rms]}


@router.delete("/roadmaps/{roadmap_id}")
def delete_roadmap(roadmap_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rm = db.query(Roadmap).filter(Roadmap.id == roadmap_id, Roadmap.user_id == current_user.id).first()
    if not rm:
        raise HTTPException(status_code=404, detail="Roadmap not found.")
    db.delete(rm)
    db.commit()
    rms = db.query(Roadmap).filter(Roadmap.user_id == current_user.id).order_by(Roadmap.id.desc()).all()
    return {"roadmaps": [_format_roadmap(r) for r in rms]}


@router.get("/saved")
def list_saved(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(SavedGuidance).filter(SavedGuidance.user_id == current_user.id).order_by(SavedGuidance.id.desc()).all()
    return {
        "saved": [
            {"id": r.id, "item_type": r.item_type, "item_id": r.item_id, "notes": r.notes, "created_at": r.created_at.isoformat()}
            for r in rows
        ]
    }


@router.post("/saved")
def toggle_saved(payload: BookmarkToggleRequest, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    existing = (
        db.query(SavedGuidance)
        .filter(
            SavedGuidance.user_id == current_user.id,
            SavedGuidance.item_type == payload.item_type,
            SavedGuidance.item_id == payload.item_id,
        )
        .first()
    )
    if existing:
        db.delete(existing)
        action = "removed"
    else:
        db.add(SavedGuidance(user_id=current_user.id, item_type=payload.item_type, item_id=payload.item_id, notes=payload.notes))
        action = "saved"
    db.commit()
    rows = db.query(SavedGuidance).filter(SavedGuidance.user_id == current_user.id).order_by(SavedGuidance.id.desc()).all()
    return {
        "action": action,
        "saved": [
            {"id": r.id, "item_type": r.item_type, "item_id": r.item_id, "notes": r.notes, "created_at": r.created_at.isoformat()}
            for r in rows
        ],
    }


@router.get("/chat")
def chat_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).order_by(ChatMessage.id.asc()).all()
    return {
        "messages": [
            {"id": m.id, "role": m.role, "content": m.content, "provider": m.provider, "created_at": m.created_at.isoformat()}
            for m in rows
        ]
    }


@router.post("/chat", status_code=status.HTTP_201_CREATED)
async def send_chat(
    payload: ChatMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_rate_limit(f"student_chat:{current_user.id}", max_requests=30, window_seconds=60)
    db.add(ChatMessage(user_id=current_user.id, role="user", content=payload.message.strip(), provider="user"))
    db.flush()

    profile_row = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    profile_dict = {
        k: v
        for k, v in _profile_to_dict(current_user, profile_row).items()
        if k not in ("user_id", "name", "email", "username")
    }

    latest_pred = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.id.desc())
        .first()
    )
    pred_dict = _format_prediction(latest_pred) if latest_pred else None

    recent = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == current_user.id)
        .order_by(ChatMessage.id.desc())
        .limit(8)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in reversed(recent)]

    # Ground counselor context with stage/stream-eligible exams, scholarships & tracked apps
    st_stream = (profile_row.stream if profile_row else "MPC").lower()
    st_grade = (profile_row.grade_level if profile_row else "12th").lower()
    st_marks = float(profile_row.twelfth_marks) if profile_row else 85.0
    is_pg = st_grade in ("undergraduate", "graduate", "postgraduate")

    eligible_exams: list[str] = []
    for ex in db.query(EntranceExam).order_by(EntranceExam.id.asc()).all():
        ex_streams = [s.lower() for s in json.loads(ex.eligible_streams_json or "[]")]
        st_lvl = getattr(ex, "stage_level", "after_12th") or "after_12th"
        stage_ok = (st_lvl in ("after_12th", "after_12th_and_pg")) if not is_pg else (st_lvl in ("postgraduate", "after_12th_and_pg", "after_12th"))
        if stage_ok and (not ex_streams or st_stream in ex_streams) and st_marks >= ex.min_12th_pct:
            eligible_exams.append(ex.short_name)

    matched_scholarships = [
        sc.title
        for sc in db.query(Scholarship).order_by(Scholarship.annual_benefit_lakh.desc()).all()
        if ((not json.loads(sc.eligible_streams_json or "[]")) or any(st_stream == s.lower() for s in json.loads(sc.eligible_streams_json or "[]")))
        and st_marks >= sc.min_marks_pct
    ][:4]

    tracked_apps = [
        f"{a.title} [{a.status}]"
        for a in db.query(ApplicationTrackerItem)
        .filter(ApplicationTrackerItem.user_id == current_user.id)
        .order_by(ApplicationTrackerItem.id.desc())
        .limit(5)
        .all()
    ]

    # Enrich counselor with student's saved colleges/courses, projects, internships, roadmap, resume & deadlines (privacy-safe)
    saved_rows = (
        db.query(SavedGuidance)
        .filter(SavedGuidance.user_id == current_user.id)
        .order_by(SavedGuidance.id.desc())
        .all()
    )
    college_ids = [int(s.item_id) for s in saved_rows if s.item_type == "college" and str(s.item_id).isdigit()]
    course_ids = [int(s.item_id) for s in saved_rows if s.item_type == "course" and str(s.item_id).isdigit()]
    college_names_by_id = {c.id: c.short_name for c in db.query(College).filter(College.id.in_(college_ids)).all()} if college_ids else {}
    course_names_by_id = {c.id: c.title for c in db.query(CourseItem).filter(CourseItem.id.in_(course_ids)).all()} if course_ids else {}
    saved_ctx = {
        "colleges": [
            (college_names_by_id.get(int(s.item_id)) if str(s.item_id).isdigit() else None) or s.notes or s.item_id
            for s in saved_rows
            if s.item_type == "college"
        ][:5],
        "courses": [
            (course_names_by_id.get(int(s.item_id)) if str(s.item_id).isdigit() else None) or s.notes or s.item_id
            for s in saved_rows
            if s.item_type == "course"
        ][:5],
    }

    proj_rows = (
        db.query(StudentProjectProgress, ProjectOpportunity)
        .join(ProjectOpportunity, ProjectOpportunity.id == StudentProjectProgress.project_id)
        .filter(StudentProjectProgress.user_id == current_user.id)
        .all()
    )
    proj_ctx = [f"{opp.title} ({prog.status})" for prog, opp in proj_rows[:5]]

    int_rows = (
        db.query(StudentInternshipTracker, InternshipOpportunity)
        .join(InternshipOpportunity, InternshipOpportunity.id == StudentInternshipTracker.internship_id)
        .filter(StudentInternshipTracker.user_id == current_user.id)
        .all()
    )
    int_ctx = [f"{opp.title} ({tr.status})" for tr, opp in int_rows[:5]]

    latest_rm = (
        db.query(Roadmap)
        .filter(Roadmap.user_id == current_user.id)
        .order_by(Roadmap.id.desc())
        .first()
    )
    rm_ctx = None
    if latest_rm:
        done_stages = sum(1 for st in latest_rm.stages if st.completed)
        total_stages = len(latest_rm.stages) or 1
        next_st = next((st.title for st in latest_rm.stages if not st.completed), None)
        rm_ctx = {
            "career_title": latest_rm.career_title,
            "progress_percent": round(done_stages * 100 / total_stages),
            "next_stage": next_st,
        }

    resumes = (
        db.query(StudentResume)
        .filter(StudentResume.user_id == current_user.id)
        .order_by(StudentResume.is_default.desc(), StudentResume.id.desc())
        .all()
    )
    resume_ctx = None
    if resumes:
        r0 = resumes[0]
        r_skills = json.loads(r0.skills_json or "[]")
        r_projs = json.loads(r0.projects_json or "[]")
        r_score = 30 + (20 if r0.summary.strip() else 0) + (20 if r_skills else 0) + (20 if r_projs else 0) + (10 if r0.target_role.strip() else 0)
        resume_ctx = {
            "count": len(resumes),
            "target_role": r0.target_role,
            "skills_count": len(r_skills),
            "projects_count": len(r_projs),
            "readiness_pct": min(100, r_score),
        }

    upcoming_dl = sync_student_deadlines(db, current_user).get("upcoming_deadlines", [])
    dl_ctx = [f"{d['title']} ({d['deadline_iso']})" for d in upcoming_dl[:4] if d.get("deadline_iso")]
    if not dl_ctx:
        dl_rows = (
            db.query(DeadlineNotification)
            .filter(DeadlineNotification.user_id == current_user.id, DeadlineNotification.status.in_(["unread", "read"]))
            .order_by(DeadlineNotification.deadline_iso.asc())
            .limit(4)
            .all()
        )
        dl_ctx = [f"{n.title} ({n.deadline_iso})" for n in dl_rows if n.deadline_iso]

    top1_rec = (pred_dict or {}).get("top_recommendations", [{}])[0] if pred_dict and pred_dict.get("top_recommendations") else {}
    skill_gaps_ctx = {"missing_skills": top1_rec.get("missing_skills", [])} if top1_rec else None

    reply_text, provider = await generate_counselor_reply(
        message=payload.message.strip(),
        profile=profile_dict,
        latest_prediction=pred_dict,
        history=history,
        eligible_exams=eligible_exams,
        matched_scholarships=matched_scholarships,
        tracked_applications=tracked_apps,
        saved_items=saved_ctx,
        projects=proj_ctx,
        internships=int_ctx,
        roadmap_summary=rm_ctx,
        resume_summary=resume_ctx,
        deadlines=dl_ctx,
        skill_gaps=skill_gaps_ctx,
    )

    assistant_msg = ChatMessage(user_id=current_user.id, role="assistant", content=reply_text, provider=provider)
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return {
        "reply": {
            "id": assistant_msg.id,
            "role": assistant_msg.role,
            "content": assistant_msg.content,
            "provider": assistant_msg.provider,
            "created_at": assistant_msg.created_at.isoformat(),
        }
    }


@router.delete("/chat")
def clear_chat(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).delete()
    db.commit()
    return {"cleared": True}


@router.get("/tickets")
def list_my_tickets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(SupportTicket).filter(SupportTicket.user_id == current_user.id).order_by(SupportTicket.id.desc()).all()
    return {
        "tickets": [
            {
                "id": t.id,
                "category": t.category,
                "subject": t.subject,
                "message": t.message,
                "status": t.status,
                "admin_reply": t.admin_reply,
                "replied_by": t.replied_by,
                "created_at": t.created_at.isoformat(),
                "updated_at": t.updated_at.isoformat(),
            }
            for t in rows
        ]
    }


@router.post("/tickets", status_code=status.HTTP_201_CREATED)
def create_ticket(
    payload: SupportTicketCreateRequest,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    ticket = SupportTicket(
        user_id=current_user.id,
        category=payload.category,
        subject=payload.subject.strip(),
        message=payload.message.strip(),
        status="open",
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    record_audit(db, "SUPPORT_TICKET_CREATE", f"ticket:{ticket.id}", actor=current_user, request=request)
    return {
        "ticket": {
            "id": ticket.id,
            "category": ticket.category,
            "subject": ticket.subject,
            "message": ticket.message,
            "status": ticket.status,
            "admin_reply": ticket.admin_reply,
            "replied_by": ticket.replied_by,
            "created_at": ticket.created_at.isoformat(),
        }
    }


def _application_dict(a: ApplicationTrackerItem) -> dict:
    return {
        "id": a.id,
        "item_type": a.item_type,
        "reference_slug": a.reference_slug,
        "title": a.title,
        "status": a.status,
        "deadline_date": a.deadline_date,
        "priority": a.priority,
        "official_url": a.official_url,
        "notes": a.notes,
        "checklist": json.loads(a.checklist_json or "[]"),
        "created_at": a.created_at.isoformat(),
        "updated_at": a.updated_at.isoformat(),
    }


@router.get("/scholarships/matched")
def matched_scholarships(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    stream = profile.stream if profile else "MPC"
    twelfth = float(profile.twelfth_marks) if profile else 85.0
    rows = db.query(Scholarship).order_by(Scholarship.id.asc()).all()

    results = []
    for sc in rows:
        streams = json.loads(sc.eligible_streams_json or "[]")
        stream_ok = (not streams) or any(stream.lower() == s.lower() for s in streams)
        marks_ok = twelfth >= sc.min_marks_pct
        profile_match = stream_ok and marks_ok

        reasons = []
        if stream_ok:
            reasons.append(f"{stream} stream accepted")
        else:
            reasons.append(f"Open to {', '.join(streams)} (your stream: {stream})")
        if marks_ok:
            reasons.append(f"12th marks {twelfth:.1f}% >= {sc.min_marks_pct:.0f}% threshold")
        else:
            reasons.append(f"Requires >= {sc.min_marks_pct:.0f}% marks (current: {twelfth:.1f}%)")

        results.append(
            {
                "id": sc.id,
                "slug": sc.slug,
                "title": sc.title,
                "provider": sc.provider,
                "category": sc.category,
                "eligible_streams": streams,
                "min_marks_pct": sc.min_marks_pct,
                "max_family_income_lpa": sc.max_family_income_lpa,
                "award_amount_display": sc.award_amount_display,
                "annual_benefit_lakh": sc.annual_benefit_lakh,
                "renewal_criteria": sc.renewal_criteria,
                "required_documents": json.loads(sc.required_documents_json or "[]"),
                "application_window": sc.application_window,
                "official_url": sc.official_url,
                "verification_status": sc.verification_status,
                "source_reference": sc.source_reference,
                "verified_at": sc.verified_at,
                "profile_match": profile_match,
                "match_reason": " • ".join(reasons),
                "limitation_note": (
                    "Final eligibility (family income certificate, category reservation, and active portal notice) "
                    "must be verified on the official scholarship portal before submission."
                ),
            }
        )
    results.sort(key=lambda x: (not x["profile_match"], -x["annual_benefit_lakh"]))
    return {"scholarships": results, "student_stream": stream, "twelfth_marks": twelfth}


@router.get("/applications")
def list_applications(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    rows = (
        db.query(ApplicationTrackerItem)
        .filter(ApplicationTrackerItem.user_id == current_user.id)
        .order_by(ApplicationTrackerItem.id.desc())
        .all()
    )
    return {"applications": [_application_dict(r) for r in rows]}


@router.post("/applications", status_code=status.HTTP_201_CREATED)
def create_application(
    payload: ApplicationTrackerCreateRequest,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    checklist = payload.checklist or [
        {"label": "Verify eligibility & official brochure", "done": False},
        {"label": "Prepare marksheets, ID & category/income docs", "done": False},
        {"label": "Complete final submission on official portal", "done": False},
    ]
    item = ApplicationTrackerItem(
        user_id=current_user.id,
        item_type=payload.item_type,
        reference_slug=payload.reference_slug.strip(),
        title=payload.title.strip(),
        status=payload.status,
        deadline_date=payload.deadline_date.strip(),
        priority=payload.priority,
        official_url=payload.official_url.strip(),
        notes=payload.notes.strip(),
        checklist_json=json.dumps(checklist),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    record_audit(db, "APPLICATION_TRACK_ADD", f"application:{item.id}", actor=current_user, details={"type": item.item_type, "title": item.title}, request=request)
    rows = (
        db.query(ApplicationTrackerItem)
        .filter(ApplicationTrackerItem.user_id == current_user.id)
        .order_by(ApplicationTrackerItem.id.desc())
        .all()
    )
    return {"application": _application_dict(item), "applications": [_application_dict(r) for r in rows]}


@router.patch("/applications/{item_id}")
def update_application(
    item_id: int,
    payload: ApplicationTrackerUpdateRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    item = db.query(ApplicationTrackerItem).filter(ApplicationTrackerItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Tracked application not found.")
    if item.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if payload.status is not None:
        item.status = payload.status
    if payload.deadline_date is not None:
        item.deadline_date = payload.deadline_date.strip()
    if payload.priority is not None:
        item.priority = payload.priority
    if payload.notes is not None:
        item.notes = payload.notes.strip()
    if payload.checklist is not None:
        item.checklist_json = json.dumps(payload.checklist)
    db.commit()
    rows = (
        db.query(ApplicationTrackerItem)
        .filter(ApplicationTrackerItem.user_id == current_user.id)
        .order_by(ApplicationTrackerItem.id.desc())
        .all()
    )
    return {"applications": [_application_dict(r) for r in rows]}


@router.delete("/applications/{item_id}")
def delete_application(
    item_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    item = db.query(ApplicationTrackerItem).filter(ApplicationTrackerItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Tracked application not found.")
    if item.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    db.delete(item)
    db.commit()
    rows = (
        db.query(ApplicationTrackerItem)
        .filter(ApplicationTrackerItem.user_id == current_user.id)
        .order_by(ApplicationTrackerItem.id.desc())
        .all()
    )
    return {"applications": [_application_dict(r) for r in rows]}


@router.get("/evaluations")
def list_my_evaluations(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    rows = (
        db.query(StudentEvaluationFeedback)
        .filter(StudentEvaluationFeedback.user_id == current_user.id)
        .order_by(StudentEvaluationFeedback.id.desc())
        .all()
    )
    return {
        "evaluations": [
            {
                "id": e.id,
                "target_type": e.target_type,
                "target_id": e.target_id,
                "rating": e.rating,
                "helpful_accuracy": e.helpful_accuracy,
                "outcome_status": e.outcome_status,
                "comment": e.comment,
                "created_at": e.created_at.isoformat(),
            }
            for e in rows
        ]
    }


@router.post("/evaluations", status_code=status.HTTP_201_CREATED)
def submit_evaluation(
    payload: StudentEvaluationCreateRequest,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    ev = StudentEvaluationFeedback(
        user_id=current_user.id,
        target_type=payload.target_type,
        target_id=payload.target_id.strip(),
        rating=payload.rating,
        helpful_accuracy=payload.helpful_accuracy,
        outcome_status=payload.outcome_status,
        comment=payload.comment.strip(),
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    record_audit(
        db,
        "STUDENT_EVALUATION_SUBMIT",
        f"evaluation:{ev.id}",
        actor=current_user,
        details={"target_type": ev.target_type, "rating": ev.rating},
        request=request,
    )
    return {
        "evaluation": {
            "id": ev.id,
            "target_type": ev.target_type,
            "target_id": ev.target_id,
            "rating": ev.rating,
            "helpful_accuracy": ev.helpful_accuracy,
            "outcome_status": ev.outcome_status,
            "comment": ev.comment,
            "created_at": ev.created_at.isoformat(),
        }
    }


@router.get("/projects/hub")
def get_student_projects_hub(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    latest_pred = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.id.desc())
        .first()
    )
    student_skills = {s.lower() for s in json.loads(profile.skills_json or "[]")} if profile else set()
    pref_titles = [c.lower() for c in json.loads(profile.career_preferences_json or "[]")] if profile else []
    target_career = (latest_pred.predicted_career.lower().replace("/", " ").replace("&", " ")) if latest_pred else ""
    grade_level = (profile.grade_level.lower() if profile else "12th")

    tracked_rows = (
        db.query(StudentProjectProgress).filter(StudentProjectProgress.user_id == current_user.id).all()
    )
    tracked_by_pid = {t.project_id: t for t in tracked_rows}

    projects = db.query(ProjectOpportunity).order_by(ProjectOpportunity.id.asc()).all()
    items = []
    for p in projects:
        req_skills = json.loads(p.required_skills_json or "[]")
        skill_hits = sum(1 for s in req_skills if s.lower() in student_skills)
        c_phrase = p.career_slug.replace("-", " ")
        career_match = (c_phrase in target_career) or any(c_phrase in pref for pref in pref_titles)
        stage_bonus = 0
        if grade_level in ("10th", "12th") and p.level == "Beginner":
            stage_bonus = 10
        elif grade_level in ("undergraduate", "graduate", "postgraduate") and p.level in ("Intermediate", "Advanced"):
            stage_bonus = 10
        score = skill_hits * 20 + (45 if career_match else 0) + stage_bonus
        prog = tracked_by_pid.get(p.id)
        items.append(
            {
                "id": p.id,
                "slug": p.slug,
                "title": p.title,
                "domain": p.domain,
                "career_slug": p.career_slug,
                "level": p.level,
                "objective": p.objective,
                "required_skills": req_skills,
                "tech_stack": json.loads(p.tech_stack_json or "[]"),
                "implementation_steps": json.loads(p.implementation_steps_json or "[]"),
                "resources": json.loads(p.resources_json or "[]"),
                "estimated_duration": p.estimated_duration,
                "recommended_score": score,
                "career_aligned": career_match,
                "progress_status": prog.status if prog else None,
                "github_url": prog.github_url if prog else "",
                "notes": prog.notes if prog else "",
            }
        )
    items.sort(key=lambda x: (-x["recommended_score"], x["id"]))
    return {"projects": items}


@router.post("/projects/track")
def upsert_project_progress(
    payload: ProjectProgressUpsertRequest,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    proj = db.query(ProjectOpportunity).filter(ProjectOpportunity.id == payload.project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found.")
    prog = (
        db.query(StudentProjectProgress)
        .filter(StudentProjectProgress.user_id == current_user.id, StudentProjectProgress.project_id == proj.id)
        .first()
    )
    if prog is None:
        prog = StudentProjectProgress(
            user_id=current_user.id,
            project_id=proj.id,
            status=payload.status,
            github_url=payload.github_url.strip(),
            notes=payload.notes.strip(),
        )
        db.add(prog)
    else:
        prog.status = payload.status
        prog.github_url = payload.github_url.strip()
        prog.notes = payload.notes.strip()
    db.commit()
    record_audit(
        db,
        "PROJECT_PROGRESS_UPSERT",
        f"project:{proj.id}",
        actor=current_user,
        details={"status": prog.status},
        request=request,
    )
    return {"tracked": True, "project_id": proj.id, "status": prog.status, "github_url": prog.github_url, "notes": prog.notes}


@router.delete("/projects/track/{project_id}")
def delete_project_progress(
    project_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    prog = (
        db.query(StudentProjectProgress)
        .filter(StudentProjectProgress.user_id == current_user.id, StudentProjectProgress.project_id == project_id)
        .first()
    )
    if not prog:
        raise HTTPException(status_code=404, detail="Tracked project not found.")
    db.delete(prog)
    db.commit()
    return {"deleted": True}


def _score_internships_for_student(
    db: Session,
    user_id: int,
    profile: StudentProfile | None,
    latest_pred: PredictionRecord | None,
) -> list[dict]:
    tracked_rows = (
        db.query(StudentInternshipTracker).filter(StudentInternshipTracker.user_id == user_id).all()
    )
    by_iid = {t.internship_id: t for t in tracked_rows}

    profile_skills = {str(s).lower() for s in json.loads(profile.skills_json or "[]")} if profile else set()
    interests = {str(s).lower() for s in json.loads(profile.interests_json or "[]")} if profile else set()
    pref_titles = [str(c).lower() for c in json.loads(profile.career_preferences_json or "[]")] if profile else []
    stream = (profile.stream if profile else "") or ""
    grade_level = (profile.grade_level if profile else "") or ""
    target_career = latest_pred.predicted_career.lower() if latest_pred else ""

    # Include skills & domains from student's tracked projects and saved courses
    proj_rows = (
        db.query(StudentProjectProgress, ProjectOpportunity)
        .join(ProjectOpportunity, ProjectOpportunity.id == StudentProjectProgress.project_id)
        .filter(StudentProjectProgress.user_id == user_id)
        .all()
    )
    project_careers = {opp.career_slug.lower() for _, opp in proj_rows}
    for _, opp in proj_rows:
        for sk in json.loads(opp.required_skills_json or "[]"):
            profile_skills.add(str(sk).lower())

    saved_course_ids = [
        int(sg.item_id)
        for sg in db.query(SavedGuidance).filter(SavedGuidance.user_id == user_id, SavedGuidance.item_type == "course").all()
        if str(sg.item_id).isdigit()
    ]
    course_careers: set[str] = set()
    if saved_course_ids:
        for c in db.query(CourseItem).filter(CourseItem.id.in_(saved_course_ids)).all():
            course_careers.add((c.career_slug or "").lower())
            for sk in json.loads(c.skills_json or "[]"):
                profile_skills.add(str(sk).lower())

    is_school_stage = grade_level.lower() in ("10th", "12th")
    rows = db.query(InternshipOpportunity).order_by(InternshipOpportunity.id.asc()).all()
    items = []
    for i in rows:
        tr = by_iid.get(i.id)
        req_skills = json.loads(i.skills_json or "[]")
        matched_skills = [s for s in req_skills if s.lower() in profile_skills]
        c_phrase = i.career_slug.replace("-", " ").lower()
        career_match = (
            (c_phrase in target_career)
            or (i.career_slug.lower() == target_career.replace(" ", "-").replace("/", "-"))
            or any(c_phrase in pref for pref in pref_titles)
            or (i.career_slug.lower() in project_careers)
            or (i.career_slug.lower() in course_careers)
        )
        stream_fit = False
        dom_low = (i.domain or "").lower()
        if stream == "BiPC" and any(k in dom_low for k in ("health", "bio", "med", "life")):
            stream_fit = True
        elif stream in ("MEC", "CEC") and any(k in dom_low for k in ("finance", "business", "analytics", "commerce")):
            stream_fit = True
        elif stream == "MPC" and any(k in dom_low for k in ("ai", "tech", "software", "cloud", "security", "eng", "data", "hardware")):
            stream_fit = True

        interest_hit = any(intr in (i.domain + " " + i.title).lower() for intr in interests if len(intr) >= 3)

        score = len(matched_skills) * 15 + (40 if career_match else 0) + (15 if stream_fit else 0) + (8 if interest_hit else 0)
        reasons: list[str] = []
        if career_match:
            reasons.append("Aligned with your target career / project / course track")
        if matched_skills:
            reasons.append(f"Matches skills: {', '.join(matched_skills[:3])}")
        if stream_fit:
            reasons.append(f"Relevant to {stream} academic stream")
        if interest_hit:
            reasons.append("Matches your stated career interests")

        elig_low = (i.eligibility_summary or "").lower()
        if is_school_stage and any(k in elig_low for k in ("b.tech", "b.e", "bachelor", "graduate", "undergraduate", "mbbs", "degree")):
            stage_fit = "Future target (typically requires UG enrollment — use for planning)"
            score -= 6
            reasons.append("Requires UG enrollment — track for after admission")
        elif is_school_stage:
            stage_fit = "Open to early learners — confirm portal prerequisites"
        else:
            stage_fit = f"Stage compatible ({grade_level or 'UG/Graduate'})"

        status_v = (i.verification_status or "unverified").lower()
        is_expired = status_v == "expired"
        verification_warning = ""
        if is_expired:
            score -= 55
            verification_warning = "Listing expired / closed — shown strictly for historical reference, not an active opening."
        elif status_v != "verified":
            score -= 15
            verification_warning = "Unverified listing — confirm active dates and eligibility directly on provider portal."

        items.append(
            {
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
                "skills": req_skills,
                "stipend_or_type": i.stipend_or_type,
                "application_url": i.application_url,
                "source_reference": i.source_reference,
                "verification_status": i.verification_status,
                "expires_at": i.expires_at,
                "verified_at": i.verified_at,
                "tracker_status": tr.status if tr else None,
                "tracker_notes": tr.notes if tr else "",
                "recommended_score": max(0, score),
                "career_aligned": career_match,
                "matched_skills": matched_skills,
                "relevance_reasons": reasons[:4] if reasons else ["General national portal opportunity — verify eligibility"],
                "stage_fit": stage_fit,
                "is_expired": is_expired,
                "verification_warning": verification_warning,
            }
        )

    items.sort(key=lambda x: (x["is_expired"], x["verification_status"] != "verified", -x["recommended_score"], x["id"]))
    return items


@router.get("/internships/hub")
def get_student_internships_hub(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    latest_pred = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.id.desc())
        .first()
    )
    items = _score_internships_for_student(db, current_user.id, profile, latest_pred)
    return {"internships": items}


@router.post("/internships/track")
def upsert_internship_tracker(
    payload: InternshipTrackUpsertRequest,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    opp = db.query(InternshipOpportunity).filter(InternshipOpportunity.id == payload.internship_id).first()
    if not opp:
        raise HTTPException(status_code=404, detail="Internship listing not found.")
    tr = (
        db.query(StudentInternshipTracker)
        .filter(StudentInternshipTracker.user_id == current_user.id, StudentInternshipTracker.internship_id == opp.id)
        .first()
    )
    if tr is None:
        tr = StudentInternshipTracker(
            user_id=current_user.id,
            internship_id=opp.id,
            status=payload.status,
            notes=payload.notes.strip(),
        )
        db.add(tr)
    else:
        tr.status = payload.status
        tr.notes = payload.notes.strip()
    db.commit()
    record_audit(
        db,
        "INTERNSHIP_TRACK_UPSERT",
        f"internship:{opp.id}",
        actor=current_user,
        details={"status": tr.status},
        request=request,
    )
    return {"tracked": True, "internship_id": opp.id, "status": tr.status, "notes": tr.notes}


@router.delete("/internships/track/{internship_id}")
def delete_internship_tracker(
    internship_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    tr = (
        db.query(StudentInternshipTracker)
        .filter(StudentInternshipTracker.user_id == current_user.id, StudentInternshipTracker.internship_id == internship_id)
        .first()
    )
    if not tr:
        raise HTTPException(status_code=404, detail="Tracked internship not found.")
    db.delete(tr)
    db.commit()
    return {"deleted": True}


def _resume_dict(r: StudentResume) -> dict:
    return {
        "id": r.id,
        "version_name": r.version_name,
        "target_role": r.target_role,
        "full_name": r.full_name,
        "email": r.email,
        "phone": r.phone,
        "location": r.location,
        "linkedin_url": r.linkedin_url,
        "github_url": r.github_url,
        "summary": r.summary,
        "education": json.loads(r.education_json or "[]"),
        "skills": json.loads(r.skills_json or "[]"),
        "projects": json.loads(r.projects_json or "[]"),
        "certifications": json.loads(r.certifications_json or "[]"),
        "experience": json.loads(r.experience_json or "[]"),
        "is_default": r.is_default,
        "created_at": r.created_at.isoformat(),
        "updated_at": r.updated_at.isoformat(),
    }


def _interview_dict(s: MockInterviewSession) -> dict:
    return {
        "id": s.id,
        "career_slug": s.career_slug,
        "course_or_domain": s.course_or_domain,
        "interview_type": s.interview_type,
        "resume_id": s.resume_id,
        "questions": json.loads(s.questions_json or "[]"),
        "answers": json.loads(s.answers_json or "[]"),
        "feedback": json.loads(s.feedback_json or "{}"),
        "overall_score": s.overall_score,
        "provider": s.provider,
        "created_at": s.created_at.isoformat(),
        "completed_at": s.completed_at.isoformat() if s.completed_at else None,
    }


@router.get("/resumes/prefill")
def prefill_resume_from_profile(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    latest_pred = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.id.desc())
        .first()
    )
    tracked_projs = (
        db.query(StudentProjectProgress, ProjectOpportunity)
        .join(ProjectOpportunity, ProjectOpportunity.id == StudentProjectProgress.project_id)
        .filter(StudentProjectProgress.user_id == current_user.id)
        .all()
    )

    education = []
    if profile:
        education.append(
            {
                "degree": f"{profile.grade_level} ({profile.stream})" if profile.grade_level != "10th" else "Class 10th Secondary",
                "institution": "Enter your school / college name",
                "score": f"12th: {profile.twelfth_marks}% | 10th: {profile.tenth_marks}%",
                "year": "Verify passing year",
            }
        )

    projects_list = [
        {
            "title": opp.title,
            "tech": ", ".join(json.loads(opp.tech_stack_json or "[]")[:4]),
            "summary": opp.objective,
            "link": prog.github_url or "",
        }
        for prog, opp in tracked_projs
    ]
    skills_list = json.loads(profile.skills_json or "[]") if profile else []
    certs_list = json.loads(profile.certificates_json or "[]") if profile else []
    prefs = json.loads(profile.career_preferences_json or "[]") if profile else []
    target_role = (latest_pred.predicted_career if latest_pred else (prefs[0] if prefs else (profile.higher_ed_preference if profile else "")))
    locs = json.loads(profile.preferred_locations_json or "[]") if profile else []

    return {
        "prefill": {
            "version_name": "ATS Resume v1",
            "target_role": target_role,
            "full_name": current_user.name,
            "email": current_user.email,
            "phone": "",
            "location": locs[0] if locs else "",
            "linkedin_url": "",
            "github_url": "",
            "summary": (
                f"{profile.grade_level} ({profile.stream}) student focused on {target_role or 'academic & career readiness'}."
                if profile
                else ""
            ),
            "education": education,
            "skills": skills_list,
            "projects": projects_list,
            "certifications": certs_list,
            "experience": [],
            "is_default": True,
        }
    }


@router.get("/resumes")
def list_student_resumes(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    rows = db.query(StudentResume).filter(StudentResume.user_id == current_user.id).order_by(StudentResume.id.desc()).all()
    return {"resumes": [_resume_dict(r) for r in rows]}


@router.post("/resumes", status_code=status.HTTP_201_CREATED)
def create_student_resume(
    payload: StudentResumePayload,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    if payload.is_default:
        db.query(StudentResume).filter(StudentResume.user_id == current_user.id).update({"is_default": False})
    r = StudentResume(
        user_id=current_user.id,
        version_name=payload.version_name.strip(),
        target_role=payload.target_role.strip(),
        full_name=payload.full_name.strip(),
        email=payload.email.strip(),
        phone=payload.phone.strip(),
        location=payload.location.strip(),
        linkedin_url=payload.linkedin_url.strip(),
        github_url=payload.github_url.strip(),
        summary=payload.summary.strip(),
        education_json=json.dumps(payload.education),
        skills_json=json.dumps([s.strip() for s in payload.skills if s.strip()]),
        projects_json=json.dumps(payload.projects),
        certifications_json=json.dumps([c.strip() for c in payload.certifications if c.strip()]),
        experience_json=json.dumps(payload.experience),
        is_default=payload.is_default,
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    record_audit(db, "RESUME_CREATE", f"resume:{r.id}", actor=current_user, details={"version": r.version_name}, request=request)
    rows = db.query(StudentResume).filter(StudentResume.user_id == current_user.id).order_by(StudentResume.id.desc()).all()
    return {"resume": _resume_dict(r), "resumes": [_resume_dict(x) for x in rows]}


@router.put("/resumes/{resume_id}")
def update_student_resume(
    resume_id: int,
    payload: StudentResumePayload,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    r = db.query(StudentResume).filter(StudentResume.id == resume_id, StudentResume.user_id == current_user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Resume version not found.")
    if payload.is_default:
        db.query(StudentResume).filter(StudentResume.user_id == current_user.id).update({"is_default": False})
    r.version_name = payload.version_name.strip()
    r.target_role = payload.target_role.strip()
    r.full_name = payload.full_name.strip()
    r.email = payload.email.strip()
    r.phone = payload.phone.strip()
    r.location = payload.location.strip()
    r.linkedin_url = payload.linkedin_url.strip()
    r.github_url = payload.github_url.strip()
    r.summary = payload.summary.strip()
    r.education_json = json.dumps(payload.education)
    r.skills_json = json.dumps([s.strip() for s in payload.skills if s.strip()])
    r.projects_json = json.dumps(payload.projects)
    r.certifications_json = json.dumps([c.strip() for c in payload.certifications if c.strip()])
    r.experience_json = json.dumps(payload.experience)
    r.is_default = payload.is_default
    db.commit()
    db.refresh(r)
    rows = db.query(StudentResume).filter(StudentResume.user_id == current_user.id).order_by(StudentResume.id.desc()).all()
    return {"resume": _resume_dict(r), "resumes": [_resume_dict(x) for x in rows]}


@router.delete("/resumes/{resume_id}")
def delete_student_resume(resume_id: int, current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    r = db.query(StudentResume).filter(StudentResume.id == resume_id, StudentResume.user_id == current_user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Resume version not found.")
    db.delete(r)
    db.commit()
    rows = db.query(StudentResume).filter(StudentResume.user_id == current_user.id).order_by(StudentResume.id.desc()).all()
    return {"resumes": [_resume_dict(x) for x in rows]}


@router.get("/mock-interviews")
def list_mock_interviews(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    rows = (
        db.query(MockInterviewSession)
        .filter(MockInterviewSession.user_id == current_user.id)
        .order_by(MockInterviewSession.id.desc())
        .limit(20)
        .all()
    )
    return {"sessions": [_interview_dict(s) for s in rows]}


@router.post("/mock-interviews/generate", status_code=status.HTTP_201_CREATED)
async def create_mock_interview(
    payload: MockInterviewGenerateRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    check_rate_limit(f"student_interview:{current_user.id}", max_requests=20, window_seconds=60)
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    profile_dict = (
        {k: v for k, v in _profile_to_dict(current_user, profile).items() if k not in ("user_id", "name", "email", "username")}
        if profile
        else {}
    )

    resume_ai_context = None
    valid_resume_id = None
    if payload.resume_id is not None:
        r = db.query(StudentResume).filter(StudentResume.id == payload.resume_id, StudentResume.user_id == current_user.id).first()
        if not r:
            raise HTTPException(status_code=404, detail="Selected resume not found.")
        full_resume = _resume_dict(r)
        resume_ai_context = {
            "skills": list(full_resume.get("skills") or []),
            "projects": [
                {"title": p.get("title", ""), "tech": p.get("tech", "")}
                for p in (full_resume.get("projects") or [])
                if isinstance(p, dict)
            ],
        }
        valid_resume_id = r.id

    questions, provider = await generate_mock_interview_questions(
        profile=profile_dict,
        resume=resume_ai_context,
        career_slug=payload.career_slug,
        course_or_domain=payload.course_or_domain,
        interview_type=payload.interview_type,
    )
    domain_label = payload.course_or_domain.strip() or CAREER_BY_SLUG.get(payload.career_slug, {}).get("title", payload.career_slug)
    session_row = MockInterviewSession(
        user_id=current_user.id,
        career_slug=payload.career_slug,
        course_or_domain=domain_label,
        interview_type=payload.interview_type,
        resume_id=valid_resume_id,
        questions_json=json.dumps(questions),
        provider=provider,
    )
    db.add(session_row)
    db.commit()
    db.refresh(session_row)
    return {"session": _interview_dict(session_row)}


@router.post("/mock-interviews/{session_id}/submit")
async def submit_mock_interview_answers(
    session_id: int,
    payload: MockInterviewSubmitRequest,
    request: Request,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    session_row = (
        db.query(MockInterviewSession)
        .filter(MockInterviewSession.id == session_id, MockInterviewSession.user_id == current_user.id)
        .first()
    )
    if not session_row:
        raise HTTPException(status_code=404, detail="Mock interview session not found.")

    questions = json.loads(session_row.questions_json or "[]")
    answers = [{"question_id": a.question_id, "answer": a.answer.strip()} for a in payload.answers]
    feedback, overall_score, provider = await evaluate_mock_interview(
        career_slug=session_row.career_slug,
        course_or_domain=session_row.course_or_domain,
        interview_type=session_row.interview_type,
        questions=questions,
        answers=answers,
    )
    session_row.answers_json = json.dumps(answers)
    session_row.feedback_json = json.dumps(feedback)
    session_row.overall_score = overall_score
    session_row.provider = provider
    session_row.completed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(session_row)
    record_audit(
        db,
        "MOCK_INTERVIEW_SUBMIT",
        f"interview:{session_row.id}",
        actor=current_user,
        details={"score": overall_score, "type": session_row.interview_type},
        request=request,
    )
    return {"session": _interview_dict(session_row)}


@router.get("/deadlines/summary")
def get_deadlines_summary(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    return sync_student_deadlines(db, current_user)


@router.post("/reminders/sync")
def trigger_reminders_sync(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    return sync_student_deadlines(db, current_user)


@router.get("/reminders/preferences")
def get_reminder_preferences(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    pref = get_or_create_preferences(db, current_user.id)
    db.commit()
    return {"preferences": format_preferences(pref)}


@router.put("/reminders/preferences")
def update_reminder_preferences(
    payload: ReminderPreferencesUpdateRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    pref = get_or_create_preferences(db, current_user.id)
    tz_clean = payload.timezone if payload.timezone in SUPPORTED_TIMEZONES else "Asia/Kolkata"
    cleaned_days = sorted({int(d) for d in payload.lead_days if 1 <= int(d) <= 90}, reverse=True) or [7, 3, 1]
    pref.enabled = payload.enabled
    pref.lead_days_json = json.dumps(cleaned_days)
    pref.timezone = tz_clean
    pref.include_exams = payload.include_exams
    pref.include_scholarships = payload.include_scholarships
    pref.include_applications = payload.include_applications
    db.commit()
    db.refresh(pref)
    return sync_student_deadlines(db, current_user)


@router.patch("/reminders/read-all")
def mark_all_reminders_read(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    rows = (
        db.query(DeadlineNotification)
        .filter(DeadlineNotification.user_id == current_user.id, DeadlineNotification.status == "unread")
        .all()
    )
    for row in rows:
        row.status = "read"
        row.read_at = now
    db.commit()
    return sync_student_deadlines(db, current_user)


@router.patch("/reminders/{notification_id}/read")
def mark_reminder_read(
    notification_id: int,
    read: bool = True,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    row = (
        db.query(DeadlineNotification)
        .filter(DeadlineNotification.id == notification_id, DeadlineNotification.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Notification not found.")
    if row.status in ("unread", "read"):
        row.status = "read" if read else "unread"
        row.read_at = datetime.now(timezone.utc) if read else None
    db.commit()
    return sync_student_deadlines(db, current_user)


@router.get("/workspace")
def get_student_workspace(current_user: User = Depends(require_student), db: Session = Depends(get_db)):
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    profile_dict = _profile_to_dict(current_user, profile)

    predictions = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.id.desc())
        .all()
    )
    latest_pred_row = predictions[0] if predictions else None
    latest_pred = _format_prediction(latest_pred_row) if latest_pred_row else None
    top_recs = latest_pred.get("top_recommendations", []) if latest_pred else []
    top1 = top_recs[0] if top_recs else None

    st_stream = (profile.stream if profile else "MPC") or "MPC"
    st_grade = (profile.grade_level if profile else "12th") or "12th"
    st_marks = float(profile.twelfth_marks) if profile else 85.0
    st_skills = profile_dict.get("skills", [])
    career_slug, target_career_title = _resolve_career_slug(latest_pred_row, profile, st_stream)

    # Profile completeness score
    missing_fields: list[str] = []
    if not profile or not st_skills:
        missing_fields.append("skills")
    if not profile or not profile_dict.get("interests"):
        missing_fields.append("interests")
    if not profile or not (profile.higher_ed_preference or "").strip():
        missing_fields.append("higher-education preference")
    if not profile or not profile_dict.get("preferred_locations"):
        missing_fields.append("preferred locations")
    completeness_pct = max(25, 100 - len(missing_fields) * 15)

    # Skill progress
    dom_info = CAREER_BY_SLUG.get(career_slug, {})
    core_skills = dom_info.get("core_skills", [])
    low_skills = {str(s).lower() for s in st_skills}
    matched_sk = top1.get("matched_skills", []) if top1 else [s for s in core_skills if s.lower() in low_skills]
    missing_sk = top1.get("missing_skills", []) if top1 else [s for s in core_skills if s.lower() not in low_skills]
    req_count = max(1, len(matched_sk) + len(missing_sk))
    skill_coverage_pct = round(len(matched_sk) * 100 / req_count) if (matched_sk or missing_sk) else 0

    # Active roadmap
    roadmaps = (
        db.query(Roadmap)
        .filter(Roadmap.user_id == current_user.id)
        .order_by(Roadmap.id.desc())
        .all()
    )
    active_rm_summary = None
    if roadmaps:
        rm = roadmaps[0]
        total_st = len(rm.stages)
        done_st = sum(1 for s in rm.stages if s.completed)
        next_stage_obj = next((s for s in rm.stages if not s.completed), None)
        active_rm_summary = {
            "id": rm.id,
            "career_slug": rm.career_slug,
            "career_title": rm.career_title,
            "timeline_summary": rm.timeline_summary,
            "completed_stages": done_st,
            "total_stages": total_st,
            "progress_percent": round(done_st * 100 / total_st) if total_st else 0,
            "next_stage": (
                {
                    "stage_number": next_stage_obj.stage_number,
                    "title": next_stage_obj.title,
                    "timeframe": next_stage_obj.timeframe,
                }
                if next_stage_obj
                else None
            ),
        }

    # Recommended courses
    all_courses = db.query(CourseItem).order_by(CourseItem.id.asc()).all()
    scored_courses = []
    missing_low = {s.lower() for s in missing_sk}
    for c in all_courses:
        c_skills = json.loads(c.skills_json or "[]")
        c_match = 1 if (c.career_slug or "").lower() == career_slug else 0
        gap_hits = sum(1 for sk in c_skills if sk.lower() in missing_low)
        scored_courses.append(
            (
                -(c_match * 30 + gap_hits * 15),
                c.id,
                {
                    "id": c.id,
                    "title": c.title,
                    "provider": c.provider,
                    "domain": c.domain,
                    "duration": c.duration,
                    "career_slug": c.career_slug,
                    "verification_status": c.verification_status,
                    "matched_gap_skills": [sk for sk in c_skills if sk.lower() in missing_low][:3],
                },
            )
        )
    scored_courses.sort(key=lambda x: (x[0], x[1]))
    recommended_courses = [x[2] for x in scored_courses[:3]]

    # Recommended colleges via shared domain-aware scorer
    rec_colleges, rec_target_career = score_colleges_for_student(db, profile, latest_pred_row, limit=3)

    # Saved guidance resolved with titles & routes
    saved_rows = (
        db.query(SavedGuidance)
        .filter(SavedGuidance.user_id == current_user.id)
        .order_by(SavedGuidance.id.desc())
        .all()
    )
    saved_college_ids = [int(s.item_id) for s in saved_rows if s.item_type == "college" and str(s.item_id).isdigit()]
    saved_course_ids = [int(s.item_id) for s in saved_rows if s.item_type == "course" and str(s.item_id).isdigit()]
    col_by_id = {c.id: c for c in db.query(College).filter(College.id.in_(saved_college_ids)).all()} if saved_college_ids else {}
    crs_by_id = {c.id: c for c in db.query(CourseItem).filter(CourseItem.id.in_(saved_course_ids)).all()} if saved_course_ids else {}

    saved_colleges = []
    saved_courses = []
    saved_careers = []
    for s in saved_rows:
        if s.item_type == "college":
            col = col_by_id.get(int(s.item_id)) if str(s.item_id).isdigit() else None
            label = col.name if col else (s.notes or s.item_id)
            saved_colleges.append(
                {
                    "id": s.id,
                    "item_id": s.item_id,
                    "title": label,
                    "short_name": col.short_name if col else (s.notes or s.item_id),
                    "route": f"/colleges?q={col.short_name if col else (s.notes or '')}",
                }
            )
        elif s.item_type == "course":
            crs = crs_by_id.get(int(s.item_id)) if str(s.item_id).isdigit() else None
            label = crs.title if crs else (s.notes or s.item_id)
            saved_courses.append(
                {
                    "id": s.id,
                    "item_id": s.item_id,
                    "title": label,
                    "route": f"/course-comparison?ids={s.item_id}" if str(s.item_id).isdigit() else "/courses",
                }
            )
        else:
            saved_careers.append(
                {"id": s.id, "item_id": s.item_id, "title": s.notes or s.item_id, "route": "/comparison"}
            )

    # Entrance exams (stage + stream)
    is_pg = st_grade.lower() in ("undergraduate", "graduate", "postgraduate")
    eligible_exam_items = []
    for ex in db.query(EntranceExam).order_by(EntranceExam.id.asc()).all():
        streams = [x.lower() for x in json.loads(ex.eligible_streams_json or "[]")]
        st_lvl = getattr(ex, "stage_level", "after_12th") or "after_12th"
        stage_ok = (st_lvl in ("after_12th", "after_12th_and_pg")) if not is_pg else (st_lvl in ("postgraduate", "after_12th_and_pg", "after_12th"))
        if stage_ok and (not streams or st_stream.lower() in streams) and st_marks >= ex.min_12th_pct:
            eligible_exam_items.append(
                {
                    "id": ex.id,
                    "slug": ex.slug,
                    "short_name": ex.short_name,
                    "name": ex.name,
                    "category": ex.category,
                    "typical_window": ex.typical_window,
                    "application_deadline_iso": getattr(ex, "application_deadline_iso", None),
                    "exam_date_iso": getattr(ex, "exam_date_iso", None),
                    "verification_status": ex.verification_status,
                }
            )

    # Matched scholarships
    matched_sch_items = []
    for sc in db.query(Scholarship).order_by(Scholarship.annual_benefit_lakh.desc()).all():
        streams = [x.lower() for x in json.loads(sc.eligible_streams_json or "[]")]
        if (not streams or st_stream.lower() in streams) and st_marks >= sc.min_marks_pct:
            matched_sch_items.append(
                {
                    "id": sc.id,
                    "slug": sc.slug,
                    "title": sc.title,
                    "award_amount_display": sc.award_amount_display,
                    "annual_benefit_lakh": sc.annual_benefit_lakh,
                    "application_window": sc.application_window,
                    "deadline_iso": getattr(sc, "deadline_iso", None),
                }
            )

    # Applications & checklists
    app_rows = (
        db.query(ApplicationTrackerItem)
        .filter(ApplicationTrackerItem.user_id == current_user.id)
        .order_by(ApplicationTrackerItem.id.desc())
        .all()
    )
    by_app_status: dict[str, int] = {}
    app_previews = []
    for a in app_rows:
        by_app_status[a.status] = by_app_status.get(a.status, 0) + 1
        if len(app_previews) < 4:
            chk = json.loads(a.checklist_json or "[]")
            done_chk = sum(1 for item in chk if isinstance(item, dict) and item.get("done"))
            app_previews.append(
                {
                    "id": a.id,
                    "item_type": a.item_type,
                    "title": a.title,
                    "status": a.status,
                    "priority": a.priority,
                    "deadline_date": a.deadline_date,
                    "checklist_done": done_chk,
                    "checklist_total": len(chk),
                }
            )

    # Synced Deadlines & Alerts
    deadlines_data = sync_student_deadlines(db, current_user)
    upcoming_dl = deadlines_data.get("upcoming_deadlines", [])
    urgent_count = sum(1 for d in upcoming_dl if d.get("days_remaining") is not None and d["days_remaining"] <= 14)

    # Projects summary
    proj_progress_rows = db.query(StudentProjectProgress).filter(StudentProjectProgress.user_id == current_user.id).all()
    proj_hub = get_student_projects_hub(current_user=current_user, db=db)["projects"]
    completed_proj = sum(1 for p in proj_progress_rows if p.status == "completed")
    in_progress_proj = sum(1 for p in proj_progress_rows if p.status == "in_progress")

    # Internships summary (personalized via _score_internships_for_student)
    intern_hub = _score_internships_for_student(db, current_user.id, profile, latest_pred_row)
    active_verified_interns = [x for x in intern_hub if not x["is_expired"] and x["verification_status"] == "verified"]
    tracked_interns = [x for x in intern_hub if x["tracker_status"]]

    # Resume readiness (privacy-safe)
    resume_rows = (
        db.query(StudentResume)
        .filter(StudentResume.user_id == current_user.id)
        .order_by(StudentResume.is_default.desc(), StudentResume.id.desc())
        .all()
    )
    if resume_rows:
        r0 = resume_rows[0]
        r_skills = json.loads(r0.skills_json or "[]")
        r_projs = json.loads(r0.projects_json or "[]")
        r_edu = json.loads(r0.education_json or "[]")
        readiness_pct = min(
            100,
            25
            + (20 if r0.summary.strip() else 0)
            + (20 if r_skills else 0)
            + (20 if r_projs else 0)
            + (15 if r_edu else 0),
        )
        resume_readiness = {
            "count": len(resume_rows),
            "default_version": r0.version_name,
            "target_role": r0.target_role or rec_target_career,
            "skills_count": len(r_skills),
            "projects_count": len(r_projs),
            "readiness_pct": readiness_pct,
            "next_tip": "Add projects or link portfolio in Resume Builder" if readiness_pct < 85 else "Ready for mock interviews & applications",
        }
    else:
        resume_readiness = {
            "count": 0,
            "default_version": None,
            "target_role": rec_target_career,
            "skills_count": len(st_skills),
            "projects_count": len(proj_progress_rows),
            "readiness_pct": 0,
            "next_tip": "Create your first ATS resume using 1-click profile & project prefill",
        }

    # Mock interview prep
    interviews = (
        db.query(MockInterviewSession)
        .filter(MockInterviewSession.user_id == current_user.id)
        .order_by(MockInterviewSession.id.desc())
        .all()
    )
    completed_interviews = [iv for iv in interviews if iv.completed_at is not None]
    interview_prep = {
        "total_sessions": len(interviews),
        "completed_sessions": len(completed_interviews),
        "latest_score": round(completed_interviews[0].overall_score, 1) if completed_interviews else None,
        "latest_domain": completed_interviews[0].course_or_domain if completed_interviews else (interviews[0].course_or_domain if interviews else None),
    }

    # Dynamic prioritized "Next Best Actions" (cap 4)
    next_actions: list[dict] = []
    if not latest_pred_row:
        next_actions.append(
            {
                "id": "run_prediction",
                "title": "Run Career Prediction (ML)",
                "detail": "Unlock domain-matched colleges, courses, skill gaps, and AI counseling.",
                "route": "/prediction",
                "cta": "Run Prediction",
                "priority": "high",
            }
        )
    if missing_fields:
        next_actions.append(
            {
                "id": "complete_profile",
                "title": f"Complete Profile ({completeness_pct}% ready)",
                "detail": f"Add {', '.join(missing_fields[:2])} to sharpen recommendations.",
                "route": "/profile",
                "cta": "Update Profile",
                "priority": "medium",
            }
        )
    if urgent_count > 0:
        next_actions.append(
            {
                "id": "review_deadlines",
                "title": f"{urgent_count} Urgent Deadline(s) Within 14 Days",
                "detail": f"Next due: {upcoming_dl[0]['title']} ({upcoming_dl[0]['deadline_iso']}).",
                "route": "/deadlines",
                "cta": "Open Deadlines",
                "priority": "high",
            }
        )
    if not active_rm_summary and latest_pred_row:
        next_actions.append(
            {
                "id": "create_roadmap",
                "title": f"Generate Roadmap for {target_career_title}",
                "detail": "Create your 7-stage semester-to-placement checklist.",
                "route": "/prediction",
                "cta": "Build Roadmap",
                "priority": "high",
            }
        )
    if missing_sk:
        next_actions.append(
            {
                "id": "close_skill_gap",
                "title": f"Close Skill Gap: {missing_sk[0]}",
                "detail": f"Currently {skill_coverage_pct}% coverage for {target_career_title}.",
                "route": f"/courses?q={missing_sk[0]}&career={career_slug}",
                "cta": "Find Courses",
                "priority": "medium",
            }
        )
    if resume_readiness["count"] == 0:
        next_actions.append(
            {
                "id": "build_resume",
                "title": "Build ATS Resume from Workspace",
                "detail": "1-click prefill pulls your education, skills, and tracked projects.",
                "route": "/resume-interview",
                "cta": "Open Resume Builder",
                "priority": "medium",
            }
        )

    total_colleges = db.query(College).count()
    verified_colleges = db.query(College).filter(College.verification_status == "verified").count()

    return {
        "student": {
            "name": current_user.name,
            "grade_level": st_grade,
            "stream": st_stream,
            "tenth_marks": profile_dict.get("tenth_marks", 85.0),
            "twelfth_marks": st_marks,
            "budget_lpa_max": profile_dict.get("budget_lpa_max", 4.0),
            "higher_ed_preference": profile_dict.get("higher_ed_preference", ""),
            "preferred_locations": profile_dict.get("preferred_locations", []),
            "skills": st_skills,
            "profile_completeness_pct": completeness_pct,
            "missing_profile_fields": missing_fields,
        },
        "career_recommendations": {
            "predicted_career": latest_pred["predicted_career"] if latest_pred else None,
            "readiness_score": latest_pred["readiness_score"] if latest_pred else None,
            "model_version": latest_pred["model_version"] if latest_pred else None,
            "top_recommendations": top_recs[:3],
            "total_runs": len(predictions),
        },
        "next_actions": next_actions[:4],
        "roadmap_summary": {"active": active_rm_summary, "total_roadmaps": len(roadmaps)},
        "recommended_courses": recommended_courses,
        "recommended_colleges": rec_colleges,
        "saved_summary": {
            "total": len(saved_rows),
            "colleges": saved_colleges[:4],
            "courses": saved_courses[:4],
            "careers": saved_careers[:4],
        },
        "entrance_exams": {"eligible_count": len(eligible_exam_items), "items": eligible_exam_items[:3]},
        "scholarships": {"matched_count": len(matched_sch_items), "items": matched_sch_items[:3]},
        "applications": {"total": len(app_rows), "by_status": by_app_status, "items": app_previews},
        "deadlines": {
            "upcoming": upcoming_dl[:4],
            "unread_count": deadlines_data.get("unread_count", 0),
            "urgent_count": urgent_count,
            "channel_disclosure": deadlines_data.get("channel_disclosure", ""),
        },
        "projects": {
            "tracked_count": len(proj_progress_rows),
            "completed_count": completed_proj,
            "in_progress_count": in_progress_proj,
            "recommended": proj_hub[:3],
        },
        "internships": {
            "tracked_count": len(tracked_interns),
            "verified_active_count": len(active_verified_interns),
            "recommended": active_verified_interns[:2] if active_verified_interns else intern_hub[:2],
        },
        "resume_readiness": resume_readiness,
        "interview_prep": interview_prep,
        "skill_progress": {
            "target_career": target_career_title,
            "career_slug": career_slug,
            "matched_count": len(matched_sk),
            "required_count": req_count,
            "coverage_pct": skill_coverage_pct,
            "matched_skills": matched_sk[:6],
            "missing_skills": missing_sk[:6],
        },
        "catalog_counts": {
            "total_colleges": total_colleges,
            "verified_colleges": verified_colleges,
        },
    }
