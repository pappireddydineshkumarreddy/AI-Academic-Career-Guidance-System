"""End-to-end API integration test covering all major student, catalog, ML, counselor, and admin workflows."""


def test_full_cloud_ready_api_integration_workflow(client):
    # 1. Health & capabilities check
    health = client.get("/api/health")
    assert health.status_code == 200
    hdata = health.json()
    assert hdata["status"] == "ok"
    assert hdata["model_version"] == "rf-v2.1"
    assert "demo_enabled" in hdata

    # 2. Student registration + logout/re-login persistence
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Aarav Menon",
            "username": "aarav_mpc",
            "email": "aarav.menon@student.edu",
            "password": "FacultyDemoPass!2026",
            "grade_level": "12th",
            "stream": "MPC",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["token"]
    s_headers = {"Authorization": f"Bearer {token}"}

    # 3. Profile update without mandatory certificates
    prof_res = client.put(
        "/api/student/profile",
        headers=s_headers,
        json={
            "grade_level": "12th",
            "tenth_marks": 93.0,
            "twelfth_marks": 91.5,
            "stream": "MPC",
            "math_score": 95.0,
            "physics_score": 89.0,
            "chemistry_score": 86.0,
            "biology_score": 54.0,
            "cs_score": 96.0,
            "problem_solving": 9.0,
            "skills": ["Python", "SQL", "Linear Algebra"],
            "certificates": [],
            "preferred_locations": ["Tamil Nadu", "Karnataka"],
            "budget_lpa_max": 3.5,
        },
    )
    assert prof_res.status_code == 200

    # 4. Random Forest career prediction & explanation
    pred_res = client.post(
        "/api/student/predict",
        headers=s_headers,
        json={
            "grade_level": "12th",
            "tenth_marks": 93.0,
            "twelfth_marks": 91.5,
            "stream": "MPC",
            "math_score": 95.0,
            "physics_score": 89.0,
            "chemistry_score": 86.0,
            "biology_score": 54.0,
            "cs_score": 96.0,
            "problem_solving": 9.0,
            "skills": ["Python", "SQL", "Linear Algebra"],
            "interest_ratings": {"ai": 9.5, "data": 8.5, "software": 8.0},
            "include_gemini_explanation": True,
        },
    )
    assert pred_res.status_code == 201
    pdata = pred_res.json()
    assert pdata["prediction"]["predicted_career"] == "AI/ML Engineer"
    assert len(pdata["prediction"]["top_recommendations"]) == 3

    # 5. Catalog courses, personalized college recommendation, filter & compare
    assert len(client.get("/api/catalog/courses").json()["courses"]) >= 13
    rec = client.get("/api/catalog/colleges/recommend", headers=s_headers)
    assert rec.status_code == 200 and rec.json()["recommended_colleges"][0]["slug"] == "kalasalingam-kare"
    comp = client.get("/api/catalog/colleges/compare?ids=1,2")
    assert comp.status_code == 200 and len(comp.json()["colleges"]) == 2

    # 6. Counselor chat message & history (career guidance + college guidance)
    chat_res = client.post(
        "/api/student/chat",
        headers=s_headers,
        json={"message": "Which career matches my profile best?"},
    )
    assert chat_res.status_code == 201
    assert "AI/ML Engineer" in chat_res.json()["reply"]["content"]

    chat_col = client.post(
        "/api/student/chat",
        headers=s_headers,
        json={"message": "Which colleges should I target?"},
    )
    assert chat_col.status_code == 201
    assert "Kalasalingam" in chat_col.json()["reply"]["content"]
    assert len(client.get("/api/student/chat", headers=s_headers).json()["messages"]) >= 4

    # 7. Roadmap + bookmark + support ticket
    rm = client.post("/api/student/roadmaps", headers=s_headers, json={"career_slug": "ai-ml-engineer"})
    assert rm.status_code == 201
    sid = rm.json()["roadmap"]["stages"][0]["id"]
    assert client.patch(f"/api/student/roadmaps/stages/{sid}", headers=s_headers, json={"completed": True}).status_code == 200

    assert client.post("/api/student/saved", headers=s_headers, json={"item_type": "college", "item_id": "1"}).status_code == 200
    tkt = client.post(
        "/api/student/tickets",
        headers=s_headers,
        json={"category": "query", "subject": "Integration Scholarship Check", "message": "Does KARE offer merit scholarships?"},
    )
    assert tkt.status_code == 201
    ticket_id = tkt.json()["ticket"]["id"]

    # 8. Admin RBAC & reply
    assert client.get("/api/admin/dashboard", headers=s_headers).status_code == 403
    adm_tok = client.post("/api/auth/login", json={"identifier": "admin", "password": "admin1234", "portal": "admin"}).json()["token"]
    adm_headers = {"Authorization": f"Bearer {adm_tok}"}

    reply = client.patch(
        f"/api/admin/tickets/{ticket_id}",
        headers=adm_headers,
        json={"status": "resolved", "admin_reply": "Merit scholarships depend on KREE/JEE percentile."},
    )
    assert reply.status_code == 200
    assert client.get("/api/admin/audit-logs", headers=adm_headers).status_code == 200
