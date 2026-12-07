"""Phase 13 Module 4: Unified Deadline Calendar & In-App Reminder Sync Engine.

Important honesty guarantees:
- Supports timezone-aware deadline evaluation across Windows and Linux via zoneinfo + fixed-offset fallback.
- Never fabricates exact dates when exams/scholarships only publish portal verification windows.
- Deduplicates generated reminders via unique (user_id, dedupe_key).
- Operates strictly via In-App Notifications (no external Email/SMS/Push service claims).
"""

from datetime import datetime, timedelta, timezone, tzinfo
import json
import re
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from sqlalchemy.orm import Session
from ..models import (
    ApplicationTrackerItem,
    DeadlineNotification,
    EntranceExam,
    InternshipOpportunity,
    ReminderPreference,
    Scholarship,
    StudentInternshipTracker,
    StudentProfile,
    User,
)

SUPPORTED_TIMEZONES: dict[str, tuple[str, timedelta]] = {
    "Asia/Kolkata": ("IST (UTC+05:30)", timedelta(hours=5, minutes=30)),
    "UTC": ("UTC (UTC+00:00)", timedelta(hours=0)),
    "Asia/Dubai": ("GST (UTC+04:00)", timedelta(hours=4)),
    "Asia/Singapore": ("SGT (UTC+08:00)", timedelta(hours=8)),
    "Europe/London": ("GMT/BST (UTC+00:00)", timedelta(hours=0)),
    "America/New_York": ("EST/EDT (UTC-05:00)", timedelta(hours=-5)),
    "America/Los_Angeles": ("PST/PDT (UTC-08:00)", timedelta(hours=-8)),
}

CHANNEL_DISCLOSURE = (
    "In-app notifications only: email, SMS, and browser push reminders are not active because external messaging gateways "
    "are not configured."
)

_ISO_DATE_RE = re.compile(r"(\d{4}-\d{2}-\d{2})")
_COMPLETED_APP_STATUSES = {"admitted_awarded", "archived"}


def resolve_tz(tz_name: str) -> tuple[str, tzinfo]:
    clean_name = tz_name if tz_name in SUPPORTED_TIMEZONES else "Asia/Kolkata"
    try:
        return clean_name, ZoneInfo(clean_name)
    except (ZoneInfoNotFoundError, KeyError, ValueError):
        _, offset = SUPPORTED_TIMEZONES[clean_name]
        return clean_name, timezone(offset, name=clean_name)


def parse_deadline_date(raw: str, tz: tzinfo) -> datetime | None:
    text = (raw or "").strip()
    if not text:
        return None
    m = _ISO_DATE_RE.search(text)
    if not m:
        return None
    try:
        d = datetime.strptime(m.group(1), "%Y-%m-%d")
        return d.replace(hour=23, minute=59, second=59, tzinfo=tz)
    except ValueError:
        return None


def get_or_create_preferences(db: Session, user_id: int) -> ReminderPreference:
    pref = db.query(ReminderPreference).filter(ReminderPreference.user_id == user_id).first()
    if pref is None:
        pref = ReminderPreference(
            user_id=user_id,
            enabled=True,
            lead_days_json=json.dumps([30, 14, 7, 3, 1]),
            timezone="Asia/Kolkata",
            include_exams=True,
            include_scholarships=True,
            include_applications=True,
        )
        db.add(pref)
        db.flush()
    return pref


def format_preferences(pref: ReminderPreference) -> dict:
    tz_name, _ = resolve_tz(pref.timezone)
    return {
        "enabled": pref.enabled,
        "lead_days": sorted({int(x) for x in json.loads(pref.lead_days_json or "[14, 7, 3, 1]")}, reverse=True),
        "timezone": tz_name,
        "timezone_label": SUPPORTED_TIMEZONES.get(tz_name, ("IST (UTC+05:30)",))[0],
        "supported_timezones": [{"id": k, "label": v[0]} for k, v in SUPPORTED_TIMEZONES.items()],
        "include_exams": pref.include_exams,
        "include_scholarships": pref.include_scholarships,
        "include_applications": pref.include_applications,
    }


def _add_unique_notification(
    db: Session,
    existing_keys: set[str],
    user_id: int,
    source_type: str,
    source_id: str,
    title: str,
    deadline_iso: str,
    deadline_display: str,
    window_days: int,
    status: str,
    message: str,
    official_url: str,
) -> None:
    dedupe_key = f"{source_type}:{source_id}:{deadline_iso or 'none'}:w{window_days}:{status if status == 'expired' else 'upcoming'}"
    if dedupe_key in existing_keys:
        return
    existing_keys.add(dedupe_key)
    db.add(
        DeadlineNotification(
            user_id=user_id,
            source_type=source_type,
            source_id=source_id,
            title=title,
            deadline_iso=deadline_iso,
            deadline_display=deadline_display,
            trigger_window_days=window_days,
            dedupe_key=dedupe_key,
            channel="in_app",
            status=status,
            message=message,
            official_url=official_url,
        )
    )


def sync_student_deadlines(db: Session, user: User, now_utc: datetime | None = None) -> dict:
    pref = get_or_create_preferences(db, user.id)
    tz_name, user_tz = resolve_tz(pref.timezone)
    ref_utc = now_utc or datetime.now(timezone.utc)
    if ref_utc.tzinfo is None:
        ref_utc = ref_utc.replace(tzinfo=timezone.utc)
    local_now = ref_utc.astimezone(user_tz)
    today_local = local_now.date()

    lead_days = sorted({int(x) for x in json.loads(pref.lead_days_json or "[30, 14, 7, 3, 1]")}, reverse=True)
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    student_stream = (profile.stream if profile else "MPC").lower()

    existing_notifs = db.query(DeadlineNotification).filter(DeadlineNotification.user_id == user.id).all()
    existing_keys = {n.dedupe_key for n in existing_notifs}

    calendar_items: list[dict] = []

    apps = db.query(ApplicationTrackerItem).filter(ApplicationTrackerItem.user_id == user.id).all()
    app_slugs = {a.reference_slug for a in apps if a.reference_slug}
    for app_item in apps:
        src_id = str(app_item.id)
        parsed_dt = parse_deadline_date(app_item.deadline_date, user_tz)
        is_completed = app_item.status in _COMPLETED_APP_STATUSES
        deadline_iso = parsed_dt.date().isoformat() if parsed_dt else ""
        days_left = (parsed_dt.date() - today_local).days if parsed_dt else None
        is_expired = (days_left is not None and days_left < 0) and not is_completed

        lifecycle_state = (
            "completed"
            if is_completed
            else ("expired" if is_expired else ("dated_upcoming" if days_left is not None else "window_check"))
        )

        if is_completed or is_expired:
            target_status = "completed" if is_completed else "expired"
            for n in existing_notifs:
                if n.source_type == "application" and n.source_id == src_id and n.status == "unread":
                    n.status = target_status

        if pref.enabled and pref.include_applications and parsed_dt and not is_completed:
            if is_expired:
                _add_unique_notification(
                    db,
                    existing_keys,
                    user.id,
                    "application",
                    src_id,
                    app_item.title,
                    deadline_iso,
                    f"{deadline_iso} ({tz_name})",
                    -1,
                    "expired",
                    f"Application deadline ({deadline_iso}) has passed. Confirm late window or archive item.",
                    app_item.official_url,
                )
            elif days_left is not None:
                matched_windows = [w for w in lead_days if days_left <= w]
                if days_left == 0 or matched_windows:
                    trigger_w = 0 if days_left == 0 else min(matched_windows)
                    due_txt = "today" if days_left == 0 else f"in {days_left} day(s)"
                    _add_unique_notification(
                        db,
                        existing_keys,
                        user.id,
                        "application",
                        src_id,
                        app_item.title,
                        deadline_iso,
                        f"{deadline_iso} ({tz_name})",
                        trigger_w,
                        "unread",
                        f"Tracked {app_item.item_type} '{app_item.title}' is due {due_txt} on {deadline_iso} ({tz_name}).",
                        app_item.official_url,
                    )

        calendar_items.append(
            {
                "source_type": "application",
                "source_id": src_id,
                "title": app_item.title,
                "status": app_item.status,
                "priority": app_item.priority,
                "deadline_raw": app_item.deadline_date or "Verify on official portal",
                "deadline_iso": deadline_iso,
                "days_remaining": days_left,
                "lifecycle_state": lifecycle_state,
                "official_url": app_item.official_url,
                "tracked": True,
            }
        )

    exams = db.query(EntranceExam).order_by(EntranceExam.id.asc()).all()
    for ex in exams:
        streams = [s.lower() for s in json.loads(ex.eligible_streams_json or "[]")]
        if streams and "all streams" not in streams and student_stream not in streams:
            continue
        raw_iso = getattr(ex, "application_deadline_iso", None) or getattr(ex, "exam_date_iso", None) or ""
        parsed_dt = parse_deadline_date(raw_iso, user_tz) or parse_deadline_date(ex.typical_window, user_tz)
        deadline_iso = parsed_dt.date().isoformat() if parsed_dt else ""
        days_left = (parsed_dt.date() - today_local).days if parsed_dt else None
        is_expired = days_left is not None and days_left < 0
        if pref.enabled and pref.include_exams and parsed_dt and ex.slug not in app_slugs and not is_expired:
            matched_windows = [w for w in lead_days if days_left is not None and days_left <= w]
            if days_left == 0 or matched_windows:
                trigger_w = 0 if days_left == 0 else min(matched_windows)
                due_txt = "today" if days_left == 0 else f"in {days_left} day(s)"
                _add_unique_notification(
                    db,
                    existing_keys,
                    user.id,
                    "exam",
                    ex.slug,
                    f"{ex.short_name} — {ex.name}",
                    deadline_iso,
                    f"{deadline_iso} ({tz_name})",
                    trigger_w,
                    "unread",
                    f"Exam deadline for {ex.short_name} is due {due_txt} ({deadline_iso}).",
                    ex.registration_url or ex.official_url,
                )
        calendar_items.append(
            {
                "source_type": "exam",
                "source_id": ex.slug,
                "title": f"{ex.short_name} — {ex.name}",
                "status": "tracked" if ex.slug in app_slugs else "eligible",
                "priority": "high" if ex.stage_level == "after_12th" else "medium",
                "deadline_raw": deadline_iso or ex.typical_window,
                "deadline_iso": deadline_iso,
                "application_deadline_iso": getattr(ex, "application_deadline_iso", None),
                "exam_date_iso": getattr(ex, "exam_date_iso", None),
                "days_remaining": days_left,
                "lifecycle_state": "expired" if is_expired else ("dated_upcoming" if days_left is not None else "window_check"),
                "verification_status": ex.verification_status,
                "source_reference": ex.source_reference,
                "official_url": ex.registration_url or ex.official_url,
                "tracked": ex.slug in app_slugs,
            }
        )

    scholarships = db.query(Scholarship).order_by(Scholarship.id.asc()).all()
    for sc in scholarships:
        streams = [s.lower() for s in json.loads(sc.eligible_streams_json or "[]")]
        if streams and "all streams" not in streams and student_stream not in streams:
            continue
        raw_iso = getattr(sc, "deadline_iso", None) or ""
        parsed_dt = parse_deadline_date(raw_iso, user_tz) or parse_deadline_date(sc.application_window, user_tz)
        deadline_iso = parsed_dt.date().isoformat() if parsed_dt else ""
        days_left = (parsed_dt.date() - today_local).days if parsed_dt else None
        is_expired = days_left is not None and days_left < 0
        if pref.enabled and pref.include_scholarships and parsed_dt and sc.slug not in app_slugs and not is_expired:
            matched_windows = [w for w in lead_days if days_left is not None and days_left <= w]
            if days_left == 0 or matched_windows:
                trigger_w = 0 if days_left == 0 else min(matched_windows)
                due_txt = "today" if days_left == 0 else f"in {days_left} day(s)"
                _add_unique_notification(
                    db,
                    existing_keys,
                    user.id,
                    "scholarship",
                    sc.slug,
                    sc.title,
                    deadline_iso,
                    f"{deadline_iso} ({tz_name})",
                    trigger_w,
                    "unread",
                    f"Scholarship '{sc.title}' application closes {due_txt} ({deadline_iso}).",
                    sc.official_url,
                )
        calendar_items.append(
            {
                "source_type": "scholarship",
                "source_id": sc.slug,
                "title": sc.title,
                "status": "tracked" if sc.slug in app_slugs else sc.category,
                "priority": "medium",
                "deadline_raw": deadline_iso or sc.application_window,
                "deadline_iso": deadline_iso,
                "days_remaining": days_left,
                "lifecycle_state": "expired" if is_expired else ("dated_upcoming" if days_left is not None else "window_check"),
                "verification_status": sc.verification_status,
                "source_reference": sc.source_reference,
                "official_url": sc.official_url,
                "tracked": sc.slug in app_slugs,
            }
        )

    tracked_internships = (
        db.query(StudentInternshipTracker, InternshipOpportunity)
        .join(InternshipOpportunity, InternshipOpportunity.id == StudentInternshipTracker.internship_id)
        .filter(StudentInternshipTracker.user_id == user.id)
        .all()
    )
    for tr, opp in tracked_internships:
        parsed_dt = parse_deadline_date(opp.expires_at or "", user_tz)
        deadline_iso = parsed_dt.date().isoformat() if parsed_dt else ""
        days_left = (parsed_dt.date() - today_local).days if parsed_dt else None
        is_closed = tr.status == "closed"
        is_expired = (opp.verification_status == "expired") or (days_left is not None and days_left < 0 and not is_closed)
        src_id = opp.slug or f"internship:{opp.id}"
        if is_closed or is_expired:
            target_status = "completed" if is_closed else "expired"
            for n in existing_notifs:
                if n.source_type == "internship" and n.source_id == src_id and n.status == "unread":
                    n.status = target_status
        if pref.enabled and parsed_dt and not is_closed and not is_expired and days_left is not None:
            matched_windows = [w for w in lead_days if days_left <= w]
            if days_left == 0 or matched_windows:
                trigger_w = 0 if days_left == 0 else min(matched_windows)
                due_txt = "today" if days_left == 0 else f"in {days_left} day(s)"
                _add_unique_notification(
                    db,
                    existing_keys,
                    user.id,
                    "internship",
                    src_id,
                    f"{opp.title} ({opp.organization})",
                    deadline_iso,
                    f"{deadline_iso} ({tz_name})",
                    trigger_w,
                    "unread",
                    f"Tracked internship '{opp.title}' deadline is due {due_txt} ({deadline_iso}).",
                    opp.application_url,
                )
        calendar_items.append(
            {
                "source_type": "internship",
                "source_id": src_id,
                "title": f"{opp.title} — {opp.organization}",
                "status": tr.status,
                "priority": "medium",
                "deadline_raw": deadline_iso or (opp.expires_at or "Check official internship portal"),
                "deadline_iso": deadline_iso,
                "days_remaining": days_left,
                "lifecycle_state": (
                    "completed"
                    if is_closed
                    else ("expired" if is_expired else ("dated_upcoming" if days_left is not None else "window_check"))
                ),
                "verification_status": opp.verification_status,
                "source_reference": opp.source_reference,
                "official_url": opp.application_url,
                "tracked": True,
            }
        )

    db.commit()

    def _sort_key(item: dict):
        d = item["days_remaining"]
        if item["lifecycle_state"] == "dated_upcoming" and d is not None:
            return (0, d, item["title"])
        if item["lifecycle_state"] == "window_check":
            return (1, 9999, item["title"])
        if item["lifecycle_state"] == "expired":
            return (2, abs(d or 0), item["title"])
        return (3, 9999, item["title"])

    calendar_items.sort(key=_sort_key)

    notifications = (
        db.query(DeadlineNotification)
        .filter(DeadlineNotification.user_id == user.id)
        .order_by(DeadlineNotification.id.desc())
        .limit(60)
        .all()
    )
    formatted_notifs = [
        {
            "id": n.id,
            "source_type": n.source_type,
            "source_id": n.source_id,
            "title": n.title,
            "deadline_iso": n.deadline_iso,
            "deadline_display": n.deadline_display,
            "trigger_window_days": n.trigger_window_days,
            "channel": n.channel,
            "status": n.status,
            "message": n.message,
            "official_url": n.official_url,
            "created_at": n.created_at.astimezone(user_tz).isoformat(),
            "read_at": n.read_at.astimezone(user_tz).isoformat() if n.read_at else None,
        }
        for n in notifications
    ]

    unread_count = sum(1 for n in formatted_notifs if n["status"] == "unread")
    upcoming_dated = [c for c in calendar_items if c["lifecycle_state"] == "dated_upcoming"]
    expired_items = [c for c in calendar_items if c["lifecycle_state"] == "expired"]

    return {
        "timezone": tz_name,
        "local_now": local_now.isoformat(),
        "preferences": format_preferences(pref),
        "calendar_items": calendar_items,
        "upcoming_deadlines": upcoming_dated,
        "expired_deadlines": expired_items,
        "notifications": formatted_notifs,
        "unread_count": unread_count,
        "channel_disclosure": CHANNEL_DISCLOSURE,
    }
