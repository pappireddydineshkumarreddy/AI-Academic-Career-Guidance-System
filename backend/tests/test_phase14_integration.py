"""Phase 14 Comprehensive Integration & Data Hygiene Tests."""


def _register_and_login(client, username: str, email: str, stream: str = "MPC", grade: str = "12th", skills=None):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": f"Test {username}",
            "username": username,
            "email": email,
            "password": "StrongPassword!123",
            "grade_level": grade,
            "stream": stream,
        },
    )
    assert reg.status_code in (200, 201), reg.text
    token = reg.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    if skills is not None:
        prof = client.put(
            "/api/student/profile",
            json={
                "grade_level": grade,
                "tenth_marks": 91.0,
                "twelfth_marks": 92.0,
                "stream": stream,
                "math_score": 90.0 if stream == "MPC" else 70.0,
                "physics_score": 88.0,
                "chemistry_score": 86.0,
                "biology_score": 94.0 if stream == "BiPC" else 65.0,
                "cs_score": 92.0 if stream == "MPC" else 60.0,
                "problem_solving": 8.5,
                "interests": ["Research", "Healthcare"] if stream == "BiPC" else ["AI", "Software"],
                "career_preferences": ["Healthcare Professional"] if stream == "BiPC" else ["AI/ML Engineer"],
                "higher_ed_preference": "MBBS / Clinical Sciences" if stream == "BiPC" else "B.Tech CSE",
                "preferred_locations": ["Tamil Nadu", "Delhi"],
                "budget_lpa_max": 3.5,
                "skills": skills,
                "certificates": [],
            },
            headers=headers,
        )
        assert prof.status_code == 200, prof.text
    return headers


def test_workspace_auth_and_student_isolation(client):
    assert client.get("/api/student/workspace").status_code == 401

    adm_login = client.post("/api/auth/demo", params={"portal": "admin"})
    assert adm_login.status_code == 200
    adm_h = {"Authorization": f"Bearer {adm_login.json()['token']}"}
    assert client.get("/api/student/workspace", headers=adm_h).status_code == 403

    h1 = _register_and_login(client, "p14_stud1", "p14_stud1@example.com", "MPC", "12th", ["Python", "SQL"])
    h2 = _register_and_login(client, "p14_stud2", "p14_stud2@example.com", "BiPC", "12th", ["Biology"])

    # Student 1 creates a bookmark; Student 2 must not see it
    bm = client.post(
        "/api/student/saved",
        json={"item_type": "course", "item_id": "1", "notes": "Student 1 Course"},
        headers=h1,
    )
    assert bm.status_code in (200, 201), bm.text

    w1 = client.get("/api/student/workspace", headers=h1)
    assert w1.status_code == 200, w1.text
    d1 = w1.json()
    for required_key in (
        "student",
        "career_recommendations",
        "next_actions",
        "roadmap_summary",
        "recommended_courses",
        "recommended_colleges",
        "saved_summary",
        "entrance_exams",
        "scholarships",
        "applications",
        "deadlines",
        "projects",
        "internships",
        "resume_readiness",
        "interview_prep",
        "skill_progress",
    ):
        assert required_key in d1
    assert "password_hash" not in str(d1)
    assert d1["saved_summary"]["total"] == 1

    w2 = client.get("/api/student/workspace", headers=h2)
    assert w2.status_code == 200
    assert w2.json()["saved_summary"]["total"] == 0


def test_college_recommendation_relevance_and_no_blind_pinning(client):
    # BiPC student should receive BiPC/Medical-aligned colleges, not blind engineering-first pinning
    h_bipc = _register_and_login(
        client,
        "p14_bipc",
        "p14_bipc@example.com",
        stream="BiPC",
        grade="12th",
        skills=["Biology", "Organic Chemistry", "Diagnostics"],
    )
    pred_bipc = client.post(
        "/api/student/predict",
        json={
            "grade_level": "12th",
            "tenth_marks": 93.0,
            "twelfth_marks": 94.0,
            "stream": "BiPC",
            "math_score": 65.0,
            "physics_score": 88.0,
            "chemistry_score": 92.0,
            "biology_score": 96.0,
            "cs_score": 55.0,
            "logical_reasoning": 8.0,
            "quantitative_ability": 7.0,
            "verbal_ability": 8.5,
            "problem_solving": 8.5,
            "interest_medical": 10.0,
            "interest_ai_ml": 2.0,
            "include_gemini_explanation": False,
        },
        headers=h_bipc,
    )
    assert pred_bipc.status_code in (200, 201), pred_bipc.text

    rec_res = client.get("/api/catalog/colleges/recommend", headers=h_bipc)
    assert rec_res.status_code == 200
    recs = rec_res.json()["recommended_colleges"]
    assert len(recs) >= 3
    top1 = recs[0]
    assert top1["slug"] != "kalasalingam-academy-kare", f"BiPC should not blindly pin KARE #1: {top1['name']}"
    assert "match_reasons" in top1 and len(top1["match_reasons"]) >= 1
    assert any(
        kw in " ".join(top1["courses"]).lower() or "bipc" in top1["explanation"].lower()
        for kw in ("mbbs", "bds", "pharmacy", "biotech", "medical", "nursing")
    )


def test_internship_personalization_and_expiration_honesty(client):
    h_ai = _register_and_login(
        client,
        "p14_intern",
        "p14_intern@example.com",
        stream="MPC",
        grade="Undergraduate",
        skills=["Python", "Machine Learning", "SQL"],
    )
    res = client.get("/api/student/internships/hub", headers=h_ai)
    assert res.status_code == 200
    internships = res.json()["internships"]
    assert len(internships) >= 4
    first = internships[0]
    assert first["verification_status"] == "verified"
    assert not first["is_expired"]
    assert "relevance_reasons" in first and len(first["relevance_reasons"]) >= 1
    assert "stage_fit" in first
    # Expired listings must sort after verified active items and carry explicit warning
    expired_rows = [i for i in internships if i["verification_status"] == "expired"]
    if expired_rows:
        assert expired_rows[0]["is_expired"] is True
        assert "expired" in expired_rows[0]["verification_warning"].lower()


def test_course_to_college_and_nullable_deadlines_sync(client):
    crs = client.get("/api/catalog/courses", params={"career": "ai-ml-engineer", "skill": "Python"})
    assert crs.status_code == 200
    courses = crs.json()["courses"]
    assert len(courses) >= 1
    assert courses[0].get("career_aligned") is True

    cols = client.get("/api/catalog/colleges", params={"course": "MBBS"})
    assert cols.status_code == 200
    assert cols.json()["total"] >= 1

    # Exams and scholarships must preserve NULL ISO deadlines when unverified — never auto-fabricated
    exams = client.get("/api/catalog/exams").json()["exams"]
    assert len(exams) >= 10
    assert all(ex["application_deadline_iso"] is None for ex in exams)

    schs = client.get("/api/catalog/scholarships").json()["scholarships"]
    assert len(schs) >= 8
    assert all(sc["deadline_iso"] is None for sc in schs)

    adm_h = {"Authorization": f"Bearer {client.post('/api/auth/demo', params={'portal': 'admin'}).json()['token']}"}
    stud_h = _register_and_login(client, "p14_ddl", "p14_ddl@example.com", "MPC", "12th", ["Python"])

    # Before adding ISO deadline, no exam alerts fire for missing dates
    pre = client.post("/api/student/reminders/sync", headers=stud_h).json()
    assert not any(n["source_type"] == "exam" for n in pre["notifications"])

    # Add an upcoming verified ISO date on an exam via Admin PATCH -> triggers reminder once (deduped!)
    from datetime import datetime, timedelta, timezone

    soon_iso = (datetime.now(timezone.utc).date() + timedelta(days=5)).isoformat()
    jee = next(e for e in exams if "jee" in e["slug"])
    upd = client.patch(
        f"/api/admin/exams/{jee['id']}",
        json={"application_deadline_iso": soon_iso, "source_reference": "NTA Verification Test"},
        headers=adm_h,
    )
    assert upd.status_code == 200, upd.text

    sync1 = client.post("/api/student/reminders/sync", headers=stud_h).json()
    exam_notifs_1 = [n for n in sync1["notifications"] if n["source_type"] == "exam" and n["source_id"] == jee["slug"]]
    assert len(exam_notifs_1) == 1

    sync2 = client.post("/api/student/reminders/sync", headers=stud_h).json()
    exam_notifs_2 = [n for n in sync2["notifications"] if n["source_type"] == "exam" and n["source_id"] == jee["slug"]]
    assert len(exam_notifs_2) == 1  # No duplicates

    # Clear test date so seeded state remains clean
    client.patch(f"/api/admin/exams/{jee['id']}", json={"application_deadline_iso": ""}, headers=adm_h)


def test_counselor_full_context_and_admin_data_quality(client, monkeypatch):
    from app.services import gemini_advisor

    stud_a = _register_and_login(client, "p14_chata", "p14_chata@example.com", "MPC", "12th", ["Python", "Docker"])
    stud_b = _register_and_login(client, "p14_chatb", "p14_chatb@example.com", "BiPC", "12th", ["Genetics"])
    client.post("/api/student/saved", json={"item_type": "college", "item_id": "1", "notes": "SecretChoiceA"}, headers=stud_a)
    client.post("/api/student/saved", json={"item_type": "college", "item_id": "3", "notes": "SecretChoiceB"}, headers=stud_b)

    captured_prompts = []

    async def _fake_call(system_prompt: str, user_prompt: str, history=None):
        captured_prompts.append((system_prompt, user_prompt))
        return "Mocked Gemini reply grounded in student workspace.", "google-gemini:mocked-test"

    # 1. Grounded fallback test (no API key)
    monkeypatch.setattr(gemini_advisor.get_settings(), "GEMINI_API_KEY", "")
    chat_fb = client.post("/api/student/chat", json={"message": "What should I do next?"}, headers=stud_a)
    assert chat_fb.status_code == 201, chat_fb.text
    assert "grounded" in chat_fb.json()["reply"]["provider"].lower()
    assert "Next Steps" in chat_fb.json()["reply"]["content"] and "12th (MPC)" in chat_fb.json()["reply"]["content"]

    # 2. Mocked Gemini provider + privacy isolation test
    monkeypatch.setattr(gemini_advisor, "_call_gemini_api", _fake_call)
    from app.routers import student as student_router
    monkeypatch.setattr(student_router, "generate_counselor_reply", gemini_advisor.generate_counselor_reply)
    chat_mock = client.post("/api/student/chat", json={"message": "Which colleges did I bookmark?"}, headers=stud_a)
    assert chat_mock.status_code == 201
    assert chat_mock.json()["reply"]["provider"] == "google-gemini:mocked-test"
    sys_p, usr_p = captured_prompts[-1]
    assert "SecretChoiceB" not in usr_p and "SecretChoiceB" not in sys_p
    assert "p14_chata@example.com" not in usr_p  # No personal email leaked to LLM

    adm_h = {"Authorization": f"Bearer {client.post('/api/auth/demo', params={'portal': 'admin'}).json()['token']}"}
    dash = client.get("/api/admin/dashboard", headers=adm_h)
    assert dash.status_code == 200
    dq = dash.json()["data_quality"]
    assert dq["colleges"]["total"] >= 513
    assert "missing_website_url" in dq["colleges"]
    assert "data_freshness" in dq
    assert "unverified" in dq["courses"]
    assert "missing_iso_deadline" in dq["exams"]
    assert "expired" in dq["internships"]

    # Student cannot access admin dashboard or edit routes
    assert client.get("/api/admin/dashboard", headers=stud_a).status_code == 403
    assert client.patch("/api/admin/colleges/1", json={"website_url": "https://example.edu"}, headers=stud_a).status_code == 403
