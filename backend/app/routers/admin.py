import json
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from ..database import get_db
from ..ml.random_forest import train_and_evaluate
from ..models import (
    ApplicationTrackerItem,
    AuditLog,
    College,
    CourseItem,
    EntranceExam,
    InternshipOpportunity,
    PredictionRecord,
    ProjectOpportunity,
    Roadmap,
    Scholarship,
    StudentEvaluationFeedback,
    StudentProfile,
    SupportTicket,
    User,
)
from ..schemas import (
    AdminCollegeCreateRequest,
    AdminCollegeUpdateRequest,
    AdminCollegeVerifyRequest,
    AdminCourseCreateRequest,
    AdminCourseUpdateRequest,
    AdminExamCreateRequest,
    AdminExamUpdateRequest,
    AdminInternshipCreateRequest,
    AdminInternshipStatusRequest,
    AdminInternshipUpdateRequest,
    AdminProjectCreateRequest,
    AdminRecordVerifyRequest,
    AdminScholarshipCreateRequest,
    AdminScholarshipUpdateRequest,
    AdminTicketReplyRequest,
    AdminUserStatusRequest,
)
from ..security import record_audit, require_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/dashboard")
def admin_dashboard(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    by_type = dict(db.query(College.institution_type, func.count(College.id)).group_by(College.institution_type).all())
    avg_rating = db.query(func.avg(StudentEvaluationFeedback.rating)).scalar()

    colleges = db.query(College).all()
    placeholder_tokens = ("verify", "tbd", "n/a", "not listed", "check official")
    col_verified = sum(1 for c in colleges if c.verification_status == "verified")
    col_aicte = sum(1 for c in colleges if c.verification_status == "aicte_ugc_listed")
    col_missing_url = sum(1 for c in colleges if not (c.website_url or "").strip())
    col_missing_adm = sum(1 for c in colleges if not (c.admissions_url or "").strip())
    col_missing_ver_at = sum(1 for c in colleges if not (c.verified_at or "").strip())
    col_placeholder_fee = sum(
        1 for c in colleges if not (c.annual_fee_inr or "").strip() or any(t in c.annual_fee_inr.lower() for t in placeholder_tokens)
    )
    col_placeholder_ctc = sum(
        1
        for c in colleges
        if not (c.highest_ctc or "").strip()
        or any(t in c.highest_ctc.lower() for t in placeholder_tokens)
        or not (c.avg_ctc or "").strip()
        or any(t in c.avg_ctc.lower() for t in placeholder_tokens)
    )
    col_missing_src = sum(1 for c in colleges if not (c.source_reference or "").strip())
    col_missing_contact = sum(1 for c in colleges if not (getattr(c, "contact_info", "") or "").strip())
    col_missing_hostel = sum(1 for c in colleges if not (getattr(c, "hostel_info", None) or "").strip())
    col_missing_ranking_year = sum(1 for c in colleges if getattr(c, "ranking_year", None) is None)
    col_ver_dates = [c.verified_at.strip() for c in colleges if (c.verified_at or "").strip()]

    courses = db.query(CourseItem).all()
    crs_verified = sum(1 for c in courses if c.verification_status == "verified")
    crs_missing_ver_at = sum(1 for c in courses if not (c.verified_at or "").strip())
    crs_ver_dates = [c.verified_at.strip() for c in courses if (c.verified_at or "").strip()]

    exams = db.query(EntranceExam).all()
    ex_verified = sum(1 for e in exams if e.verification_status == "verified")
    ex_with_iso = sum(1 for e in exams if (getattr(e, "application_deadline_iso", None) or getattr(e, "exam_date_iso", None)))
    ex_missing_procedure = sum(1 for e in exams if not (getattr(e, "application_procedure", None) or "").strip())

    scholarships = db.query(Scholarship).all()
    sch_verified = sum(1 for s in scholarships if s.verification_status == "verified")
    sch_with_iso = sum(1 for s in scholarships if getattr(s, "deadline_iso", None))

    internships = db.query(InternshipOpportunity).all()
    int_verified = sum(1 for i in internships if i.verification_status == "verified")
    int_unverified = sum(1 for i in internships if i.verification_status == "unverified")
    int_expired = sum(1 for i in internships if i.verification_status == "expired")

    return {
        "stats": {
            "total_students": db.query(User).filter(User.role == "student").count(),
            "total_predictions": db.query(PredictionRecord).count(),
            "total_roadmaps": db.query(Roadmap).count(),
            "open_tickets": db.query(SupportTicket).filter(SupportTicket.status != "resolved").count(),
            "total_colleges": len(colleges),
            "college_types": by_type,
            "audit_events": db.query(AuditLog).count(),
            "total_exams": len(exams),
            "total_scholarships": len(scholarships),
            "total_applications": db.query(ApplicationTrackerItem).count(),
            "total_evaluations": db.query(StudentEvaluationFeedback).count(),
            "avg_student_rating": round(float(avg_rating), 2) if avg_rating is not None else None,
            "total_courses": len(courses),
            "total_projects": db.query(ProjectOpportunity).count(),
            "total_internships": len(internships),
        },
        "data_quality": {
            "colleges": {
                "total": len(colleges),
                "verified": col_verified,
                "registry_listed": col_aicte,
                "other_unverified": max(0, len(colleges) - col_verified - col_aicte),
                "missing_website_url": col_missing_url,
                "missing_admissions_url": col_missing_adm,
                "missing_verified_at": col_missing_ver_at,
                "missing_source_reference": col_missing_src,
                "missing_contact_info": col_missing_contact,
                "missing_hostel_info": col_missing_hostel,
                "missing_ranking_year": col_missing_ranking_year,
                "placeholder_fees": col_placeholder_fee,
                "placeholder_ctc": col_placeholder_ctc,
            },
            "data_freshness": {
                "latest_college_verified_at": max(col_ver_dates) if col_ver_dates else None,
                "latest_course_verified_at": max(crs_ver_dates) if crs_ver_dates else None,
                "unverified_or_undated_courses": crs_missing_ver_at,
                "undated_colleges": col_missing_ver_at,
            },
            "courses": {
                "total": len(courses),
                "verified": crs_verified,
                "unverified": len(courses) - crs_verified,
                "missing_verified_at": crs_missing_ver_at,
            },
            "exams": {
                "total": len(exams),
                "verified": ex_verified,
                "unverified": len(exams) - ex_verified,
                "with_iso_deadline": ex_with_iso,
                "missing_iso_deadline": len(exams) - ex_with_iso,
                "missing_application_procedure": ex_missing_procedure,
            },
            "scholarships": {
                "total": len(scholarships),
                "verified": sch_verified,
                "unverified": len(scholarships) - sch_verified,
                "with_iso_deadline": sch_with_iso,
                "missing_iso_deadline": len(scholarships) - sch_with_iso,
            },
            "internships": {
                "total": len(internships),
                "verified": int_verified,
                "unverified": int_unverified,
                "expired": int_expired,
            },
        },
    }


@router.get("/students")
def list_students(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    users = db.query(User).filter(User.role == "student").order_by(User.id.desc()).all()
    results = []
    for u in users:
        p = db.query(StudentProfile).filter(StudentProfile.user_id == u.id).first()
        latest_pred = (
            db.query(PredictionRecord)
            .filter(PredictionRecord.user_id == u.id)
            .order_by(PredictionRecord.id.desc())
            .first()
        )
        results.append(
            {
                "id": u.id,
                "name": u.name,
                "username": u.username,
                "email": u.email,
                "is_active": u.is_active,
                "grade_level": p.grade_level if p else "N/A",
                "stream": p.stream if p else "N/A",
                "twelfth_marks": p.twelfth_marks if p else None,
                "latest_career": latest_pred.predicted_career if latest_pred else None,
                "readiness_score": latest_pred.readiness_score if latest_pred else None,
                "created_at": u.created_at.isoformat(),
            }
        )
    return {"students": results}


@router.get("/students/{user_id}")
def get_student_detail(user_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    student = db.query(User).filter(User.id == user_id, User.role == "student").first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
    p = db.query(StudentProfile).filter(StudentProfile.user_id == student.id).first()
    preds = (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == student.id)
        .order_by(PredictionRecord.id.desc())
        .limit(5)
        .all()
    )
    tickets = (
        db.query(SupportTicket)
        .filter(SupportTicket.user_id == student.id)
        .order_by(SupportTicket.id.desc())
        .all()
    )
    return {
        "student": {
            "id": student.id,
            "name": student.name,
            "username": student.username,
            "email": student.email,
            "is_active": student.is_active,
            "created_at": student.created_at.isoformat(),
        },
        "profile": {
            "grade_level": p.grade_level,
            "stream": p.stream,
            "tenth_marks": p.tenth_marks,
            "twelfth_marks": p.twelfth_marks,
            "math_score": p.math_score,
            "physics_score": p.physics_score,
            "chemistry_score": p.chemistry_score,
            "biology_score": p.biology_score,
            "cs_score": p.cs_score,
            "higher_ed_preference": p.higher_ed_preference,
            "budget_lpa_max": p.budget_lpa_max,
            "skills": json.loads(p.skills_json or "[]"),
            "preferred_locations": json.loads(p.preferred_locations_json or "[]"),
        }
        if p
        else None,
        "predictions": [
            {
                "id": pr.id,
                "predicted_career": pr.predicted_career,
                "readiness_score": pr.readiness_score,
                "model_version": pr.model_version,
                "created_at": pr.created_at.isoformat(),
            }
            for pr in preds
        ],
        "tickets_count": len(tickets),
    }


@router.patch("/students/{user_id}/status")
def toggle_student_status(
    user_id: int,
    payload: AdminUserStatusRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    student = db.query(User).filter(User.id == user_id, User.role == "student").first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
    student.is_active = payload.is_active
    db.commit()
    record_audit(
        db,
        "ADMIN_USER_STATUS",
        f"user:{student.id}",
        actor=admin,
        details={"is_active": payload.is_active},
        request=request,
    )
    return {"id": student.id, "is_active": student.is_active}


@router.get("/tickets")
def list_all_tickets(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(SupportTicket).order_by(SupportTicket.id.desc()).all()
    tickets = []
    for t in rows:
        u = db.query(User).filter(User.id == t.user_id).first()
        tickets.append(
            {
                "id": t.id,
                "user_id": t.user_id,
                "student_name": u.name if u else "Unknown",
                "student_email": u.email if u else "",
                "category": t.category,
                "subject": t.subject,
                "message": t.message,
                "status": t.status,
                "admin_reply": t.admin_reply,
                "replied_by": t.replied_by,
                "created_at": t.created_at.isoformat(),
                "updated_at": t.updated_at.isoformat(),
            }
        )
    return {"tickets": tickets}


@router.patch("/tickets/{ticket_id}")
def reply_ticket(
    ticket_id: int,
    payload: AdminTicketReplyRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ticket = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")
    ticket.status = payload.status
    ticket.admin_reply = payload.admin_reply.strip()
    ticket.replied_by = admin.email
    db.commit()
    db.refresh(ticket)
    record_audit(
        db,
        "ADMIN_TICKET_REPLY",
        f"ticket:{ticket.id}",
        actor=admin,
        details={"status": payload.status},
        request=request,
    )
    return {"ticket": {"id": ticket.id, "status": ticket.status, "admin_reply": ticket.admin_reply, "replied_by": ticket.replied_by}}


@router.get("/audit-logs")
def get_audit_logs(limit: int = 50, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(AuditLog).order_by(AuditLog.id.desc()).limit(min(limit, 200)).all()
    return {
        "logs": [
            {
                "id": r.id,
                "actor_email": r.actor_email,
                "action": r.action,
                "resource": r.resource,
                "details": json.loads(r.details_json or "{}"),
                "ip_address": r.ip_address,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }


@router.post("/colleges", status_code=status.HTTP_201_CREATED)
def add_college(
    payload: AdminCollegeCreateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    slug = payload.short_name.lower().replace(" ", "-") + "-" + str(db.query(College).count() + 1)
    c = College(
        slug=slug,
        name=payload.name.strip(),
        short_name=payload.short_name.strip(),
        institution_type=payload.institution_type,
        state=payload.state.strip(),
        city=payload.city.strip(),
        nirf_rank=payload.nirf_rank,
        naac_grade=payload.naac_grade,
        courses_json=json.dumps(payload.courses),
        entrance_exams_json=json.dumps(payload.entrance_exams),
        eligibility_summary=payload.eligibility_summary,
        annual_fee_inr=payload.annual_fee_inr,
        fee_numeric_lakh=payload.fee_numeric_lakh,
        highest_ctc=payload.highest_ctc,
        avg_ctc=payload.avg_ctc,
        verification_status=payload.verification_status,
        source_reference=payload.source_reference,
        website_url=payload.website_url.strip(),
        admissions_url=payload.admissions_url.strip(),
        contact_info=payload.contact_info.strip(),
        verified_at=payload.verified_at.strip(),
        is_featured_premier=payload.is_featured_premier,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    record_audit(db, "ADMIN_COLLEGE_ADD", f"college:{c.id}", actor=admin, details={"name": c.name}, request=request)
    return {"id": c.id, "name": c.name}


@router.delete("/colleges/{college_id}")
def delete_college(
    college_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(College).filter(College.id == college_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="College not found.")
    name = c.name
    db.delete(c)
    db.commit()
    record_audit(db, "ADMIN_COLLEGE_DELETE", f"college:{college_id}", actor=admin, details={"name": name}, request=request)
    return {"deleted": True}


@router.post("/ml/retrain")
def retrain_ml_model(request: Request, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    _, metadata = train_and_evaluate(force=True)
    record_audit(db, "ADMIN_ML_RETRAIN", "ml:random_forest", actor=admin, details={"test_accuracy": metadata["test_accuracy"]}, request=request)
    return {"model": metadata}


@router.patch("/colleges/{college_id}/verify")
def verify_college(
    college_id: int,
    payload: AdminCollegeVerifyRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(College).filter(College.id == college_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="College not found.")
    c.verification_status = payload.verification_status
    db.commit()
    record_audit(db, "ADMIN_COLLEGE_VERIFY", f"college:{c.id}", actor=admin, details={"status": payload.verification_status}, request=request)
    return {"id": c.id, "verification_status": c.verification_status}


@router.post("/courses", status_code=status.HTTP_201_CREATED)
def add_course(
    payload: AdminCourseCreateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    slug = payload.title.lower().replace(" ", "-")[:48] + "-" + str(db.query(CourseItem).count() + 1)
    item = CourseItem(
        slug=slug,
        title=payload.title.strip(),
        provider=payload.provider.strip(),
        domain=payload.domain.strip(),
        level=payload.level,
        duration=payload.duration,
        skills_json=json.dumps(payload.skills),
        subjects_json=json.dumps(payload.subjects or payload.skills),
        eligibility_summary=payload.eligibility_summary.strip() or "Unverified — check provider portal",
        min_marks_pct=payload.min_marks_pct,
        entrance_exams_json=json.dumps(payload.entrance_exams),
        fee_info=payload.fee_info.strip() or "Unverified — verify fee on provider portal",
        career_outcomes_json=json.dumps(payload.career_outcomes),
        higher_study_options_json=json.dumps(payload.higher_study_options),
        career_slug=payload.career_slug,
        url=payload.url.strip(),
        verification_status=payload.verification_status,
        source_reference=payload.source_reference.strip() or f"{payload.provider.strip()} Official Listing",
        verified_at=payload.verified_at.strip(),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    record_audit(db, "ADMIN_COURSE_ADD", f"course:{item.id}", actor=admin, details={"title": item.title}, request=request)
    return {"id": item.id, "title": item.title}


@router.patch("/courses/{course_id}/verify")
def verify_course(
    course_id: int,
    payload: AdminRecordVerifyRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone
    item = db.query(CourseItem).filter(CourseItem.id == course_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Course not found.")
    item.verification_status = payload.verification_status
    if payload.verification_status == "verified" and not item.verified_at:
        item.verified_at = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    db.commit()
    record_audit(db, "ADMIN_COURSE_VERIFY", f"course:{item.id}", actor=admin, details={"status": payload.verification_status}, request=request)
    return {"id": item.id, "verification_status": item.verification_status, "verified_at": item.verified_at}


@router.delete("/courses/{course_id}")
def delete_course(
    course_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    item = db.query(CourseItem).filter(CourseItem.id == course_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Course not found.")
    title = item.title
    db.delete(item)
    db.commit()
    record_audit(db, "ADMIN_COURSE_DELETE", f"course:{course_id}", actor=admin, details={"title": title}, request=request)
    return {"deleted": True}


@router.get("/evaluations")
def list_all_evaluations(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(StudentEvaluationFeedback).order_by(StudentEvaluationFeedback.id.desc()).limit(100).all()
    items = []
    for ev in rows:
        u = db.query(User).filter(User.id == ev.user_id).first()
        items.append(
            {
                "id": ev.id,
                "student_name": u.name if u else "Student",
                "student_email": u.email if u else "",
                "target_type": ev.target_type,
                "target_id": ev.target_id,
                "rating": ev.rating,
                "helpful_accuracy": ev.helpful_accuracy,
                "outcome_status": ev.outcome_status,
                "comment": ev.comment,
                "created_at": ev.created_at.isoformat(),
            }
        )
    return {"evaluations": items}


@router.post("/exams", status_code=status.HTTP_201_CREATED)
def add_exam(
    payload: AdminExamCreateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    slug = payload.short_name.lower().replace(" ", "-")[:48] + "-" + str(db.query(EntranceExam).count() + 1)
    ex = EntranceExam(
        slug=slug,
        name=payload.name.strip(),
        short_name=payload.short_name.strip(),
        category=payload.category.strip(),
        stage_level=payload.stage_level,
        conducting_body=payload.conducting_body.strip(),
        eligible_streams_json=json.dumps(payload.eligible_streams or ["MPC"]),
        min_12th_pct=payload.min_12th_pct,
        exam_mode=payload.exam_mode.strip(),
        exam_frequency=payload.exam_frequency.strip(),
        typical_window=payload.typical_window.strip(),
        application_deadline_iso=(payload.application_deadline_iso or "").strip() or None,
        exam_date_iso=(payload.exam_date_iso or "").strip() or None,
        syllabus_summary=payload.syllabus_summary.strip(),
        application_fee_info=payload.application_fee_info.strip(),
        official_url=payload.official_url.strip(),
        registration_url=payload.registration_url.strip() or payload.official_url.strip(),
        verification_status=payload.verification_status,
        source_reference=payload.source_reference.strip(),
        verified_at=payload.verified_at.strip(),
    )
    db.add(ex)
    db.commit()
    db.refresh(ex)
    record_audit(db, "ADMIN_EXAM_ADD", f"exam:{ex.id}", actor=admin, details={"short_name": ex.short_name}, request=request)
    return {"id": ex.id, "short_name": ex.short_name}


@router.patch("/exams/{exam_id}/verify")
def verify_exam(
    exam_id: int,
    payload: AdminRecordVerifyRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ex = db.query(EntranceExam).filter(EntranceExam.id == exam_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Entrance exam not found.")
    ex.verification_status = payload.verification_status
    db.commit()
    record_audit(db, "ADMIN_EXAM_VERIFY", f"exam:{ex.id}", actor=admin, details={"status": payload.verification_status}, request=request)
    return {"id": ex.id, "verification_status": ex.verification_status}


@router.delete("/exams/{exam_id}")
def delete_exam(
    exam_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ex = db.query(EntranceExam).filter(EntranceExam.id == exam_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Entrance exam not found.")
    short_name = ex.short_name
    db.delete(ex)
    db.commit()
    record_audit(db, "ADMIN_EXAM_DELETE", f"exam:{exam_id}", actor=admin, details={"short_name": short_name}, request=request)
    return {"deleted": True}


@router.post("/scholarships", status_code=status.HTTP_201_CREATED)
def add_scholarship(
    payload: AdminScholarshipCreateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    slug = payload.title.lower().replace(" ", "-")[:48] + "-" + str(db.query(Scholarship).count() + 1)
    sc = Scholarship(
        slug=slug,
        title=payload.title.strip(),
        provider=payload.provider.strip(),
        category=payload.category.strip(),
        eligible_streams_json=json.dumps(payload.eligible_streams or ["MPC", "BiPC"]),
        min_marks_pct=payload.min_marks_pct,
        max_family_income_lpa=payload.max_family_income_lpa,
        award_amount_display=payload.award_amount_display.strip(),
        annual_benefit_lakh=payload.annual_benefit_lakh,
        renewal_criteria=payload.renewal_criteria.strip(),
        required_documents_json=json.dumps(payload.required_documents or ["Marksheet", "Income Certificate"]),
        application_window=payload.application_window.strip(),
        deadline_iso=(payload.deadline_iso or "").strip() or None,
        official_url=payload.official_url.strip(),
        verification_status=payload.verification_status,
        source_reference=payload.source_reference.strip(),
        verified_at=payload.verified_at.strip(),
    )
    db.add(sc)
    db.commit()
    db.refresh(sc)
    record_audit(db, "ADMIN_SCHOLARSHIP_ADD", f"scholarship:{sc.id}", actor=admin, details={"title": sc.title}, request=request)
    return {"id": sc.id, "title": sc.title}


@router.patch("/scholarships/{scholarship_id}/verify")
def verify_scholarship(
    scholarship_id: int,
    payload: AdminRecordVerifyRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    sc = db.query(Scholarship).filter(Scholarship.id == scholarship_id).first()
    if not sc:
        raise HTTPException(status_code=404, detail="Scholarship not found.")
    sc.verification_status = payload.verification_status
    db.commit()
    record_audit(db, "ADMIN_SCHOLARSHIP_VERIFY", f"scholarship:{sc.id}", actor=admin, details={"status": payload.verification_status}, request=request)
    return {"id": sc.id, "verification_status": sc.verification_status}


@router.delete("/scholarships/{scholarship_id}")
def delete_scholarship(
    scholarship_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    sc = db.query(Scholarship).filter(Scholarship.id == scholarship_id).first()
    if not sc:
        raise HTTPException(status_code=404, detail="Scholarship not found.")
    title = sc.title
    db.delete(sc)
    db.commit()
    record_audit(db, "ADMIN_SCHOLARSHIP_DELETE", f"scholarship:{scholarship_id}", actor=admin, details={"title": title}, request=request)
    return {"deleted": True}


@router.post("/projects", status_code=status.HTTP_201_CREATED)
def add_project(
    payload: AdminProjectCreateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    slug = payload.title.lower().replace(" ", "-")[:48] + "-" + str(db.query(ProjectOpportunity).count() + 1)
    p = ProjectOpportunity(
        slug=slug,
        title=payload.title.strip(),
        domain=payload.domain.strip(),
        career_slug=payload.career_slug.strip(),
        level=payload.level,
        objective=payload.objective.strip(),
        required_skills_json=json.dumps(payload.required_skills),
        tech_stack_json=json.dumps(payload.tech_stack),
        implementation_steps_json=json.dumps(payload.implementation_steps),
        resources_json=json.dumps(payload.resources),
        estimated_duration=payload.estimated_duration.strip(),
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    record_audit(db, "ADMIN_PROJECT_ADD", f"project:{p.id}", actor=admin, details={"title": p.title}, request=request)
    return {"id": p.id, "title": p.title}


@router.delete("/projects/{project_id}")
def delete_project(
    project_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    p = db.query(ProjectOpportunity).filter(ProjectOpportunity.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found.")
    title = p.title
    db.delete(p)
    db.commit()
    record_audit(db, "ADMIN_PROJECT_DELETE", f"project:{project_id}", actor=admin, details={"title": title}, request=request)
    return {"deleted": True}


@router.post("/internships", status_code=status.HTTP_201_CREATED)
def add_internship(
    payload: AdminInternshipCreateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    slug = payload.title.lower().replace(" ", "-")[:48] + "-" + str(db.query(InternshipOpportunity).count() + 1)
    i = InternshipOpportunity(
        slug=slug,
        title=payload.title.strip(),
        organization=payload.organization.strip(),
        domain=payload.domain.strip(),
        career_slug=payload.career_slug.strip(),
        location=payload.location.strip(),
        mode=payload.mode.strip(),
        duration=payload.duration.strip(),
        eligibility_summary=payload.eligibility_summary.strip(),
        skills_json=json.dumps(payload.skills),
        stipend_or_type=payload.stipend_or_type.strip(),
        application_url=payload.application_url.strip(),
        source_reference=payload.source_reference.strip(),
        verification_status=payload.verification_status,
        expires_at=payload.expires_at.strip(),
        verified_at=payload.verified_at.strip() or ("2026-11-29" if payload.verification_status == "verified" else ""),
    )
    db.add(i)
    db.commit()
    db.refresh(i)
    record_audit(db, "ADMIN_INTERNSHIP_ADD", f"internship:{i.id}", actor=admin, details={"title": i.title}, request=request)
    return {"id": i.id, "title": i.title}


@router.patch("/internships/{internship_id}/status")
def update_internship_status(
    internship_id: int,
    payload: AdminInternshipStatusRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    i = db.query(InternshipOpportunity).filter(InternshipOpportunity.id == internship_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Internship listing not found.")
    i.verification_status = payload.verification_status
    if payload.expires_at is not None:
        i.expires_at = payload.expires_at.strip()
    if payload.verification_status == "verified":
        i.verified_at = "2026-11-29"
    db.commit()
    record_audit(
        db,
        "ADMIN_INTERNSHIP_STATUS",
        f"internship:{i.id}",
        actor=admin,
        details={"verification_status": i.verification_status},
        request=request,
    )
    return {"id": i.id, "verification_status": i.verification_status, "verified_at": i.verified_at}


@router.delete("/internships/{internship_id}")
def delete_internship(
    internship_id: int,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    i = db.query(InternshipOpportunity).filter(InternshipOpportunity.id == internship_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Internship listing not found.")
    title = i.title
    db.delete(i)
    db.commit()
    record_audit(db, "ADMIN_INTERNSHIP_DELETE", f"internship:{internship_id}", actor=admin, details={"title": title}, request=request)
    return {"deleted": True}


@router.patch("/colleges/{college_id}")
def update_college(
    college_id: int,
    payload: AdminCollegeUpdateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    c = db.query(College).filter(College.id == college_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="College not found.")
    data = payload.model_dump(exclude_unset=True)
    for field, val in data.items():
        if field in ("hostel_info", "scholarship_notes", "campus_facilities"):
            setattr(c, field, (val or "").strip() or None)
        else:
            setattr(c, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    db.refresh(c)
    record_audit(db, "ADMIN_COLLEGE_UPDATE", f"college:{c.id}", actor=admin, details={"fields": sorted(data.keys())}, request=request)
    return {"id": c.id, "verification_status": c.verification_status}


@router.patch("/courses/{course_id}")
def update_course(
    course_id: int,
    payload: AdminCourseUpdateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    item = db.query(CourseItem).filter(CourseItem.id == course_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Course not found.")
    data = payload.model_dump(exclude_unset=True)
    for field, val in data.items():
        setattr(item, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    db.refresh(item)
    record_audit(db, "ADMIN_COURSE_UPDATE", f"course:{item.id}", actor=admin, details={"fields": sorted(data.keys())}, request=request)
    return {"id": item.id, "verification_status": item.verification_status}


@router.patch("/exams/{exam_id}")
def update_exam(
    exam_id: int,
    payload: AdminExamUpdateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    ex = db.query(EntranceExam).filter(EntranceExam.id == exam_id).first()
    if not ex:
        raise HTTPException(status_code=404, detail="Entrance exam not found.")
    data = payload.model_dump(exclude_unset=True)
    for field, val in data.items():
        if field in ("application_deadline_iso", "exam_date_iso", "application_procedure"):
            setattr(ex, field, (val or "").strip() or None)
        elif field == "required_documents":
            cleaned = [str(item).strip() for item in (val or []) if str(item).strip()]
            ex.required_documents_json = json.dumps(cleaned) if cleaned else None
        else:
            setattr(ex, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    db.refresh(ex)
    record_audit(db, "ADMIN_EXAM_UPDATE", f"exam:{ex.id}", actor=admin, details={"fields": sorted(data.keys())}, request=request)
    return {"id": ex.id, "verification_status": ex.verification_status}


@router.patch("/scholarships/{scholarship_id}")
def update_scholarship(
    scholarship_id: int,
    payload: AdminScholarshipUpdateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    sc = db.query(Scholarship).filter(Scholarship.id == scholarship_id).first()
    if not sc:
        raise HTTPException(status_code=404, detail="Scholarship not found.")
    data = payload.model_dump(exclude_unset=True)
    for field, val in data.items():
        if field == "deadline_iso":
            setattr(sc, field, (val or "").strip() or None)
        else:
            setattr(sc, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    db.refresh(sc)
    record_audit(db, "ADMIN_SCHOLARSHIP_UPDATE", f"scholarship:{sc.id}", actor=admin, details={"fields": sorted(data.keys())}, request=request)
    return {"id": sc.id, "verification_status": sc.verification_status}


@router.patch("/internships/{internship_id}")
def update_internship(
    internship_id: int,
    payload: AdminInternshipUpdateRequest,
    request: Request,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    i = db.query(InternshipOpportunity).filter(InternshipOpportunity.id == internship_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Internship listing not found.")
    data = payload.model_dump(exclude_unset=True)
    for field, val in data.items():
        setattr(i, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    db.refresh(i)
    record_audit(db, "ADMIN_INTERNSHIP_UPDATE", f"internship:{i.id}", actor=admin, details={"fields": sorted(data.keys())}, request=request)
    return {"id": i.id, "verification_status": i.verification_status}
