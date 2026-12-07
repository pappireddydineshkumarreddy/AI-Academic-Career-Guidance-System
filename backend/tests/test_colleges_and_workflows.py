def test_college_directory_513_filters_and_comparison(client):
    stats = client.get("/api/catalog/colleges/stats").json()
    assert stats["total"] == 513
    assert stats["states_count"] == 28
    assert stats["by_type"] == {"Autonomous": 1, "Deemed": 47, "Government": 145, "Private": 320}

    # KARE featured first with verified URLs and timestamp
    page1 = client.get("/api/catalog/colleges?limit=10").json()
    kare = page1["colleges"][0]
    assert kare["slug"] == "kalasalingam-kare"
    assert kare["website_url"] == "https://www.kalasalingam.ac.in/"
    assert kare["admissions_url"] == "https://apply.kalasalingam.ac.in/"
    assert kare["verified_at"] == "2026-11-29"

    # Full 513-college catalog has unique names/slugs and safe verified-or-empty URLs
    all_rows = []
    for pg in range(1, 7):
        res = client.get(f"/api/catalog/colleges?page={pg}&limit=100")
        assert res.status_code == 200
        all_rows.extend(res.json()["colleges"])
    assert len(all_rows) == 513
    assert len({c["name"] for c in all_rows}) == 513
    assert len({c["slug"] for c in all_rows}) == 513
    assert all(" / " not in c["name"] for c in all_rows)
    verified_webs = [c for c in all_rows if c["website_url"]]
    unverified_webs = [c for c in all_rows if not c["website_url"]]
    assert len(verified_webs) >= 200
    assert len(unverified_webs) >= 1
    assert all(c["website_url"].startswith(("https://", "http://")) for c in verified_webs)
    assert all(c["verified_at"] != "" for c in verified_webs)
    assert all(c["verified_at"] == "" for c in unverified_webs)

    # Private prioritized before Government by default
    types_order = [c["institution_type"] for c in page1["colleges"]]
    assert "Government" not in types_order

    # Filter by state, course, and max_fee
    tn_ai = client.get("/api/catalog/colleges?state=Tamil%20Nadu&course=AI&max_fee=2.0").json()
    assert tn_ai["total"] >= 1
    assert all(c["state"] == "Tamil Nadu" and c["fee_numeric_lakh"] <= 2.0 for c in tn_ai["colleges"])

    # Government colleges remain discoverable
    gov = client.get("/api/catalog/colleges?institution_type=Government&limit=5").json()
    assert gov["total"] == 145
    assert all(c["institution_type"] == "Government" for c in gov["colleges"])

    # Comparison endpoint
    comp = client.get("/api/catalog/colleges/compare").json()
    assert len(comp["colleges"]) == 3


def test_end_to_end_student_and_admin_journeys(client):
    # Register new student
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Meera Nair",
            "username": "meeranair",
            "email": "meera@student.edu",
            "password": "password123",
            "grade_level": "12th",
            "stream": "MPC",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['token']}"}

    # Profile without certificates (not mandatory after 12th)
    prof = client.put(
        "/api/student/profile",
        headers=headers,
        json={
            "grade_level": "12th",
            "tenth_marks": 91.0,
            "twelfth_marks": 90.0,
            "stream": "MPC",
            "math_score": 94.0,
            "physics_score": 88.0,
            "chemistry_score": 84.0,
            "biology_score": 50.0,
            "cs_score": 95.0,
            "problem_solving": 9.0,
            "skills": ["Python", "SQL"],
            "certificates": [],
            "preferred_locations": ["Tamil Nadu"],
            "budget_lpa_max": 3.0,
        },
    )
    assert prof.status_code == 200

    # Predict -> Roadmap -> Toggle -> Save -> Chat -> Ticket
    pred = client.post(
        "/api/student/predict",
        headers=headers,
        json={
            "grade_level": "12th",
            "tenth_marks": 91.0,
            "twelfth_marks": 90.0,
            "stream": "MPC",
            "math_score": 94.0,
            "physics_score": 88.0,
            "chemistry_score": 84.0,
            "biology_score": 50.0,
            "cs_score": 95.0,
            "problem_solving": 9.0,
            "skills": ["Python", "SQL"],
            "interest_ratings": {"ai": 9.5},
            "include_gemini_explanation": True,
        },
    )
    assert pred.status_code == 201
    assert pred.json()["prediction"]["predicted_career"] == "AI/ML Engineer"

    rm = client.post("/api/student/roadmaps", headers=headers, json={"career_slug": "ai-ml-engineer"})
    assert rm.status_code == 201
    stage_id = rm.json()["roadmap"]["stages"][0]["id"]
    assert client.patch(f"/api/student/roadmaps/stages/{stage_id}", headers=headers, json={"completed": True}).status_code == 200

    saved = client.post("/api/student/saved", headers=headers, json={"item_type": "college", "item_id": "1", "notes": "KARE"})
    assert saved.status_code == 200 and len(saved.json()["saved"]) == 1

    ticket = client.post(
        "/api/student/tickets",
        headers=headers,
        json={"category": "query", "subject": "Hostel & Fee Query", "message": "Confirm KARE annual hostel fee."},
    )
    assert ticket.status_code == 201
    ticket_id = ticket.json()["ticket"]["id"]

    # Re-login verifies persistence
    relogin = client.post("/api/auth/login", json={"identifier": "meeranair", "password": "password123", "portal": "student"})
    assert relogin.status_code == 200
    h2 = {"Authorization": f"Bearer {relogin.json()['token']}"}
    assert len(client.get("/api/student/predictions", headers=h2).json()["predictions"]) == 1
    assert len(client.get("/api/student/roadmaps", headers=h2).json()["roadmaps"]) == 1

    # Admin login -> verify student detail -> reply ticket -> verify/add/delete college & course
    adm_tok = client.post("/api/auth/login", json={"identifier": "admin", "password": "admin1234", "portal": "admin"}).json()["token"]
    adm_h = {"Authorization": f"Bearer {adm_tok}"}
    assert client.patch(f"/api/admin/tickets/{ticket_id}", headers=adm_h, json={"status": "resolved", "admin_reply": "Confirmed on portal."}).status_code == 200

    # Student sees admin reply
    my_t = client.get("/api/student/tickets", headers=h2).json()["tickets"][0]
    assert my_t["status"] == "resolved" and my_t["admin_reply"] == "Confirmed on portal."

    # Admin college add/verify/delete + course add/delete
    c_add = client.post(
        "/api/admin/colleges",
        headers=adm_h,
        json={"name": "Test Tech Inst", "short_name": "TTI", "institution_type": "Private", "state": "Tamil Nadu", "city": "Madurai"},
    )
    assert c_add.status_code == 201
    cid = c_add.json()["id"]
    assert client.patch(f"/api/admin/colleges/{cid}/verify", headers=adm_h, json={"verification_status": "verified"}).status_code == 200
    assert client.delete(f"/api/admin/colleges/{cid}", headers=adm_h).status_code == 200

    crs = client.post("/api/admin/courses", headers=adm_h, json={"title": "Test Course", "provider": "NPTEL", "domain": "AI & Data"})
    assert crs.status_code == 201
    assert client.delete(f"/api/admin/courses/{crs.json()['id']}", headers=adm_h).status_code == 200
