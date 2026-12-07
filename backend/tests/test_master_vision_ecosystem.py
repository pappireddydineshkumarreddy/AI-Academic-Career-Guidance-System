def _login_headers(client, portal: str):
    res = client.post(f"/api/auth/demo?portal={portal}")
    assert res.status_code == 200
    token = res.json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_exams_scholarships_and_fee_planner_catalog(client):
    exams_res = client.get("/api/catalog/exams")
    assert exams_res.status_code == 200
    exams = exams_res.json()["exams"]
    assert len(exams) >= 10
    assert all(e["verification_status"] == "verified" and e["source_reference"] and e["verified_at"] for e in exams)

    eng_exams = client.get("/api/catalog/exams?category=Engineering&stream=MPC")
    assert eng_exams.status_code == 200
    assert any(e["short_name"] == "JEE Main" for e in eng_exams.json()["exams"])

    sch_res = client.get("/api/catalog/scholarships?max_income=8.0")
    assert sch_res.status_code == 200
    scholarships = sch_res.json()["scholarships"]
    assert len(scholarships) >= 6
    assert all(s["source_reference"] and s["verified_at"] for s in scholarships)

    fee_res = client.post(
        "/api/catalog/fee-plan",
        json={
            "annual_tuition_lakh": 2.0,
            "duration_years": 4,
            "annual_living_lakh": 0.5,
            "annual_scholarship_lakh": 0.5,
            "family_contribution_lakh": 3.0,
            "loan_interest_rate_pct": 9.0,
            "loan_tenure_years": 5,
        },
    )
    assert fee_res.status_code == 200
    plan = fee_res.json()["plan"]
    assert plan["gross_total_lakh"] == 10.0
    assert plan["total_scholarship_offset_lakh"] == 2.0
    assert plan["net_total_cost_lakh"] == 8.0
    assert plan["loan_principal_lakh"] == 5.0
    assert plan["estimated_monthly_emi_inr"] > 0
    assert "disclaimer" in plan and len(plan["disclaimer"]) > 20


def test_student_matched_scholarships_applications_and_evaluations(client):
    student_headers = _login_headers(client, "student")
    admin_headers = _login_headers(client, "admin")

    # Profile-matched scholarships
    matched_res = client.get("/api/student/scholarships/matched", headers=student_headers)
    assert matched_res.status_code == 200
    matched = matched_res.json()["scholarships"]
    assert len(matched) >= 8
    assert any(item["profile_match"] is True for item in matched)
    assert all("limitation_note" in item for item in matched)

    # Application tracker CRUD + checklist
    apps_res = client.get("/api/student/applications", headers=student_headers)
    assert apps_res.status_code == 200
    initial_count = len(apps_res.json()["applications"])
    assert initial_count >= 1

    create_res = client.post(
        "/api/student/applications",
        headers=student_headers,
        json={
            "item_type": "scholarship",
            "reference_slug": "pm-usp-central-sector",
            "title": "PM-USP Central Sector Scheme",
            "status": "preparing",
            "deadline_date": "Annual NSP Cycle (Verify live deadline on scholarships.gov.in)",
            "priority": "high",
            "official_url": "https://scholarships.gov.in/",
            "checklist": [{"label": "Upload marksheet", "done": False}],
        },
    )
    assert create_res.status_code == 201
    created_id = create_res.json()["application"]["id"]

    patch_res = client.patch(
        f"/api/student/applications/{created_id}",
        headers=student_headers,
        json={"status": "applied", "checklist": [{"label": "Upload marksheet", "done": True}]},
    )
    assert patch_res.status_code == 200
    updated_item = [a for a in patch_res.json()["applications"] if a["id"] == created_id][0]
    assert updated_item["status"] == "applied"
    assert updated_item["checklist"][0]["done"] is True

    del_res = client.delete(f"/api/student/applications/{created_id}", headers=student_headers)
    assert del_res.status_code == 200
    assert len(del_res.json()["applications"]) == initial_count

    # Student structured evaluation feedback
    eval_res = client.post(
        "/api/student/evaluations",
        headers=student_headers,
        json={
            "target_type": "prediction",
            "target_id": "1",
            "rating": 5,
            "helpful_accuracy": "accurate",
            "outcome_status": "shortlisting",
            "comment": "Helpful match explanation and KARE/NIT college options.",
        },
    )
    assert eval_res.status_code == 201
    assert eval_res.json()["evaluation"]["rating"] == 5

    # Student cannot access admin evaluation log
    assert client.get("/api/admin/evaluations", headers=student_headers).status_code == 403

    # Admin can manage exams, scholarships, and view evaluations
    admin_evals = client.get("/api/admin/evaluations", headers=admin_headers)
    assert admin_evals.status_code == 200
    assert len(admin_evals.json()["evaluations"]) >= 1

    dash = client.get("/api/admin/dashboard", headers=admin_headers).json()["stats"]
    assert dash["total_exams"] >= 10
    assert dash["total_scholarships"] >= 8
    assert dash["avg_student_rating"] == 5.0

    ex_add = client.post(
        "/api/admin/exams",
        headers=admin_headers,
        json={
            "short_name": "TESTCET",
            "name": "Test State Entrance Exam",
            "category": "Engineering",
            "conducting_body": "State Board",
            "eligible_streams": ["MPC"],
            "official_url": "https://example.edu.in/",
        },
    )
    assert ex_add.status_code == 201
    ex_id = ex_add.json()["id"]
    assert client.patch(f"/api/admin/exams/{ex_id}/verify", headers=admin_headers, json={"verification_status": "pending_verification"}).status_code == 200
    assert client.delete(f"/api/admin/exams/{ex_id}", headers=admin_headers).status_code == 200

    sc_add = client.post(
        "/api/admin/scholarships",
        headers=admin_headers,
        json={
            "title": "Test Merit Grant",
            "provider": "Test Foundation",
            "category": "Government Merit",
            "award_amount_display": "₹25,000/yr",
            "official_url": "https://example.edu.in/",
        },
    )
    assert sc_add.status_code == 201
    sc_id = sc_add.json()["id"]
    assert client.patch(f"/api/admin/scholarships/{sc_id}/verify", headers=admin_headers, json={"verification_status": "pending_verification"}).status_code == 200
    assert client.delete(f"/api/admin/scholarships/{sc_id}", headers=admin_headers).status_code == 200


def test_phase12_hardening_neutrality_and_transparency(client, monkeypatch):
    import asyncio
    from app.services import gemini_advisor

    admin_headers = _login_headers(client, "admin")
    student_headers = _login_headers(client, "student")

    # 1. PG entrance exams & stage filtering (no PG-only exam shown when stage=after_12th)
    all_exams = client.get("/api/catalog/exams").json()["exams"]
    slugs_all = {e["slug"] for e in all_exams}
    assert {"gate", "clat", "neet-pg"}.issubset(slugs_all)

    after12_exams = client.get("/api/catalog/exams?stage=after_12th").json()["exams"]
    slugs_12 = {e["slug"] for e in after12_exams}
    assert "jee-main" in slugs_12 and "clat" in slugs_12
    assert "gate" not in slugs_12 and "neet-pg" not in slugs_12

    # 2. Course source transparency + Admin verify toggle (honest defaults without fake verified dates)
    courses = client.get("/api/catalog/courses").json()["courses"]
    assert len(courses) >= 13
    first_course = courses[0]
    assert first_course["verification_status"] in ("unverified", "verified")
    assert first_course["source_reference"] != ""
    verify_res = client.patch(
        f"/api/admin/courses/{first_course['id']}/verify",
        headers=admin_headers,
        json={"verification_status": "verified"},
    )
    assert verify_res.status_code == 200 and verify_res.json()["verification_status"] == "verified"

    # 3. BiPC Healthcare prediction neutrality (must NOT recommend KARE engineering college)
    bipc_pred = client.post(
        "/api/catalog/predict-preview",
        json={
            "grade_level": "12th",
            "tenth_marks": 91.0,
            "twelfth_marks": 90.0,
            "stream": "BiPC",
            "math_score": 60.0,
            "physics_score": 84.0,
            "chemistry_score": 88.0,
            "biology_score": 96.0,
            "cs_score": 55.0,
            "problem_solving": 8.0,
            "skills": ["Biology"],
            "interest_ratings": {"healthcare": 9.8, "ai": 2.0},
            "include_gemini_explanation": True,
        },
    ).json()
    assert bipc_pred["prediction"]["predicted_career"] == "Healthcare Professional"
    assert "Kalasalingam" not in bipc_pred["prediction"]["gemini_explanation"]

    # 4. Grounded counselor context includes tracked apps / scholarships & obeys stage constraints
    chat_res = client.post(
        "/api/student/chat",
        headers=student_headers,
        json={"message": "What entrance exams and scholarships fit my profile?"},
    )
    assert chat_res.status_code == 201
    content = chat_res.json()["reply"]["content"]
    assert "GATE" not in content  # 12th demo student must not be pushed GATE

    # 5. Gemini transient 503 retry succeeds on attempt 2 (mocked httpx)
    calls = {"n": 0}

    class FakeResp:
        def __init__(self, status_code, data=None):
            self.status_code = status_code
            self._data = data or {}

        def json(self):
            return self._data

    class FakeClient:
        def __init__(self, *a, **kw):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def post(self, *a, **kw):
            calls["n"] += 1
            if calls["n"] == 1:
                return FakeResp(503)
            return FakeResp(200, {"candidates": [{"content": {"parts": [{"text": "Recovered on retry!"}]}}]})

    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-retry")
    from app.config import get_settings
    get_settings.cache_clear()
    monkeypatch.setattr(gemini_advisor.httpx, "AsyncClient", FakeClient)
    try:
        txt, prov = asyncio.run(gemini_advisor._call_gemini_api("sys", "usr"))
        assert calls["n"] == 2
        assert txt == "Recovered on retry!"
        assert prov.startswith("google-gemini:")
    finally:
        monkeypatch.delenv("GEMINI_API_KEY", raising=False)
        get_settings.cache_clear()
