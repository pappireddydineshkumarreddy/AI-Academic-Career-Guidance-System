def _login_demo(client, portal: str) -> dict:
    res = client.post(f"/api/auth/demo?portal={portal}")
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['token']}"}


def test_module1_course_comparison_and_rbac(client):
    # Catalog courses expose honest comparison fields without fabricating fees
    courses_res = client.get("/api/catalog/courses")
    assert courses_res.status_code == 200, courses_res.text
    courses = courses_res.json()["courses"]
    assert len(courses) >= 12
    c1, c2 = courses[0], courses[1]
    assert isinstance(c1["subjects"], list) and len(c1["subjects"]) > 0
    assert isinstance(c1["entrance_exams"], list)
    assert isinstance(c1["higher_study_options"], list)
    assert "Unverified" in c1["fee_info"]

    # Side-by-side comparison endpoint preserves requested order and returns full matrix fields
    cmp_res = client.get(f"/api/catalog/courses/compare?ids={c2['id']},{c1['id']}")
    assert cmp_res.status_code == 200, cmp_res.text
    compared = cmp_res.json()["courses"]
    assert [c["id"] for c in compared] == [c2["id"], c1["id"]]

    # Student can save compared course to workspace; student cannot create admin courses
    stu_headers = _login_demo(client, "student")
    save_res = client.post(
        "/api/student/saved",
        headers=stu_headers,
        json={"item_type": "course", "item_id": str(c1["id"]), "notes": c1["title"]},
    )
    assert save_res.status_code == 200, save_res.text
    assert any(s["item_type"] == "course" and s["item_id"] == str(c1["id"]) for s in save_res.json()["saved"])

    forbidden = client.post(
        "/api/admin/courses",
        headers=stu_headers,
        json={"title": "Unauthorized Course", "provider": "Fake", "domain": "AI & Data"},
    )
    assert forbidden.status_code == 403

    # Admin can add a verified course with explicit fee/subjects/exams and see it in compare
    adm_headers = _login_demo(client, "admin")
    created = client.post(
        "/api/admin/courses",
        headers=adm_headers,
        json={
            "title": "NPTEL Data Structures Verified",
            "provider": "NPTEL IIT Madras",
            "domain": "Tech & Eng",
            "level": "Intermediate",
            "duration": "12 Weeks",
            "skills": ["Algorithms", "Trees"],
            "subjects": ["Arrays", "Graphs", "Dynamic Programming"],
            "eligibility_summary": "12th MPC or Undergraduate CS",
            "min_marks_pct": 60.0,
            "entrance_exams": ["JEE Main", "GATE"],
            "fee_info": "Free audit / ₹1,000 exam fee (NPTEL verified)",
            "career_outcomes": ["Software Developer"],
            "higher_study_options": ["B.Tech CSE", "M.Tech CSE"],
            "career_slug": "software-developer",
            "url": "https://nptel.ac.in/",
            "verification_status": "verified",
            "source_reference": "NPTEL Official Course Page",
            "verified_at": "2026-11-29",
        },
    )
    assert created.status_code == 201, created.text
    new_id = created.json()["id"]
    cmp2 = client.get(f"/api/catalog/courses/compare?ids={new_id}")
    assert cmp2.status_code == 200
    assert cmp2.json()["courses"][0]["fee_info"] == "Free audit / ₹1,000 exam fee (NPTEL verified)"


def test_module2_projects_internships_hub_and_rbac(client):
    # Public catalog exposes projects and verified/expired/unverified internship portals without fabrication
    proj_res = client.get("/api/catalog/projects?level=Beginner")
    assert proj_res.status_code == 200, proj_res.text
    projects = proj_res.json()["projects"]
    assert len(projects) >= 2
    assert all(p["level"] == "Beginner" for p in projects)

    int_res = client.get("/api/catalog/internships")
    assert int_res.status_code == 200, int_res.text
    internships = int_res.json()["internships"]
    statuses = {i["verification_status"] for i in internships}
    assert {"verified", "expired", "unverified"}.issubset(statuses)

    # Student tracks project progress + internship status cleanly and persists across reload
    stu_headers = _login_demo(client, "student")
    hub_res = client.get("/api/student/projects/hub", headers=stu_headers)
    assert hub_res.status_code == 200
    first_proj = hub_res.json()["projects"][0]
    tr_proj = client.post(
        "/api/student/projects/track",
        headers=stu_headers,
        json={
            "project_id": first_proj["id"],
            "status": "in_progress",
            "github_url": "https://github.com/student/ml-explorer",
            "notes": "Training Random Forest baseline",
        },
    )
    assert tr_proj.status_code == 200, tr_proj.text
    assert tr_proj.json()["status"] == "in_progress"

    hub_after = client.get("/api/student/projects/hub", headers=stu_headers)
    matched = [p for p in hub_after.json()["projects"] if p["id"] == first_proj["id"]][0]
    assert matched["progress_status"] == "in_progress"
    assert matched["github_url"] == "https://github.com/student/ml-explorer"

    first_int = internships[0]
    tr_int = client.post(
        "/api/student/internships/track",
        headers=stu_headers,
        json={"internship_id": first_int["id"], "status": "applied", "notes": "Submitted on AICTE portal"},
    )
    assert tr_int.status_code == 200
    assert any(
        i["id"] == first_int["id"] and i["tracker_status"] == "applied"
        for i in client.get("/api/student/internships/hub", headers=stu_headers).json()["internships"]
    )

    # RBAC: student cannot add/verify admin internship; admin can add, mark expired, and delete
    assert client.post(
        "/api/admin/internships",
        headers=stu_headers,
        json={"title": "Blocked", "organization": "Test", "domain": "AI & Data"},
    ).status_code == 403

    adm_headers = _login_demo(client, "admin")
    assert client.post(
        "/api/student/projects/track",
        headers=adm_headers,
        json={"project_id": first_proj["id"], "status": "saved"},
    ).status_code == 403

    adm_add = client.post(
        "/api/admin/internships",
        headers=adm_headers,
        json={
            "title": "NIELIT Official Fellowship Window",
            "organization": "NIELIT",
            "domain": "Cloud",
            "verification_status": "verified",
            "source_reference": "Admin NIELIT Check",
        },
    )
    assert adm_add.status_code == 201
    new_iid = adm_add.json()["id"]
    exp_res = client.patch(
        f"/api/admin/internships/{new_iid}/status",
        headers=adm_headers,
        json={"verification_status": "expired", "expires_at": "2026-11-01"},
    )
    assert exp_res.status_code == 200 and exp_res.json()["verification_status"] == "expired"
    assert client.delete(f"/api/admin/internships/{new_iid}", headers=adm_headers).status_code == 200


def test_module3_resume_mock_interview_and_privacy(client):
    stu_headers = _login_demo(client, "student")

    # Prefill draws only real profile/projects without inventing experience
    pf = client.get("/api/student/resumes/prefill", headers=stu_headers)
    assert pf.status_code == 200, pf.text
    prefill = pf.json()["prefill"]
    assert prefill["experience"] == []
    assert prefill["certifications"] == []
    assert len(prefill["education"]) >= 1

    # Save multiple resume versions and verify persistence + update
    r1 = client.post(
        "/api/student/resumes",
        headers=stu_headers,
        json={**prefill, "version_name": "ML Summer Resume", "summary": "Focused on Python & Scikit-learn."},
    )
    assert r1.status_code == 201, r1.text
    rid = r1.json()["resume"]["id"]

    r2 = client.post(
        "/api/student/resumes",
        headers=stu_headers,
        json={**prefill, "version_name": "Backend Internship Resume", "is_default": False},
    )
    assert r2.status_code == 201
    assert len(r2.json()["resumes"]) >= 2

    upd = client.put(
        f"/api/student/resumes/{rid}",
        headers=stu_headers,
        json={**prefill, "version_name": "ML Summer Resume v2", "summary": "Updated summary"},
    )
    assert upd.status_code == 200 and upd.json()["resume"]["version_name"] == "ML Summer Resume v2"

    # Privacy/RBAC: Register second student and confirm isolation; admin blocked from student resumes
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Other Student",
            "username": "other_p13",
            "email": "other_p13@student.edu",
            "password": "password123",
            "grade_level": "12th",
            "stream": "BiPC",
        },
    )
    assert reg.status_code == 201
    other_headers = {"Authorization": f"Bearer {reg.json()['token']}"}
    assert client.put(f"/api/student/resumes/{rid}", headers=other_headers, json=prefill).status_code == 404
    assert client.delete(f"/api/student/resumes/{rid}", headers=other_headers).status_code == 404

    adm_headers = _login_demo(client, "admin")
    assert client.get("/api/student/resumes", headers=adm_headers).status_code == 403

    # AI Mock Interview: generate grounded technical interview -> submit answers -> inspect history & limitation disclosure
    gen = client.post(
        "/api/student/mock-interviews/generate",
        headers=stu_headers,
        json={"career_slug": "ai-ml-engineer", "interview_type": "technical", "resume_id": rid},
    )
    assert gen.status_code == 201, gen.text
    sess = gen.json()["session"]
    assert len(sess["questions"]) == 4

    answers = [
        {"question_id": q["id"], "answer": "In scikit-learn I use stratified splits, validation metrics, latency checks, and API tests."}
        for q in sess["questions"]
    ]
    sub = client.post(
        f"/api/student/mock-interviews/{sess['id']}/submit",
        headers=stu_headers,
        json={"answers": answers},
    )
    assert sub.status_code == 200, sub.text
    scored = sub.json()["session"]
    assert scored["overall_score"] > 0
    assert "practice feedback only" in scored["feedback"]["limitation_note"].lower()
    assert len(client.get("/api/student/mock-interviews", headers=stu_headers).json()["sessions"]) >= 1


def test_module4_deadline_reminders_timezone_dedupe_and_lifecycle(client):
    from datetime import date, timedelta

    stu_headers = _login_demo(client, "student")
    soon_iso = (date.today() + timedelta(days=5)).isoformat()
    past_iso = (date.today() - timedelta(days=3)).isoformat()

    # Add an upcoming dated application & an expired application
    up_app = client.post(
        "/api/student/applications",
        headers=stu_headers,
        json={
            "item_type": "exam",
            "title": "BITSAT Session 1 Deadline",
            "status": "preparing",
            "deadline_date": soon_iso,
            "priority": "high",
            "official_url": "https://www.bitsadmission.com/",
        },
    )
    assert up_app.status_code == 201, up_app.text
    up_id = up_app.json()["application"]["id"]

    exp_app = client.post(
        "/api/student/applications",
        headers=stu_headers,
        json={
            "item_type": "scholarship",
            "title": "Old Closed Scholarship",
            "status": "shortlisted",
            "deadline_date": past_iso,
            "priority": "low",
        },
    )
    assert exp_app.status_code == 201

    # Sync once -> creates unread alert for soon_iso & expired alert for past_iso
    s1 = client.get("/api/student/deadlines/summary", headers=stu_headers)
    assert s1.status_code == 200, s1.text
    d1 = s1.json()
    assert "not active" in d1["channel_disclosure"].lower()
    bits_notifs = [n for n in d1["notifications"] if n["source_type"] == "application" and n["source_id"] == str(up_id)]
    assert len(bits_notifs) == 1
    assert bits_notifs[0]["status"] == "unread"
    assert bits_notifs[0]["channel"] == "in_app"

    # Duplicate prevention: repeated sync must NOT duplicate reminder row
    s2 = client.post("/api/student/reminders/sync", headers=stu_headers)
    assert s2.status_code == 200
    bits_notifs_after = [n for n in s2.json()["notifications"] if n["source_type"] == "application" and n["source_id"] == str(up_id)]
    assert len(bits_notifs_after) == 1

    # Timezone update persists & formats timestamps cleanly
    pref_res = client.put(
        "/api/student/reminders/preferences",
        headers=stu_headers,
        json={
            "enabled": True,
            "lead_days": [30, 14, 7, 3, 1],
            "timezone": "UTC",
            "include_exams": True,
            "include_scholarships": True,
            "include_applications": True,
        },
    )
    assert pref_res.status_code == 200
    assert pref_res.json()["timezone"] == "UTC"

    # Read / unread toggle & completed application transition
    nid = bits_notifs[0]["id"]
    rd = client.patch(f"/api/student/reminders/{nid}/read", headers=stu_headers)
    assert rd.status_code == 200
    assert [n for n in rd.json()["notifications"] if n["id"] == nid][0]["status"] == "read"

    # When application is marked admitted_awarded (completed), unread reminders do not re-trigger
    client.patch(
        f"/api/student/applications/{up_id}",
        headers=stu_headers,
        json={"status": "admitted_awarded"},
    )
    s3 = client.post("/api/student/reminders/sync", headers=stu_headers)
    assert any(c["source_id"] == str(up_id) and c["lifecycle_state"] == "completed" for c in s3.json()["calendar_items"])
