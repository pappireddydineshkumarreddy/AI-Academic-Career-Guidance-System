"""Phase 15 Stage C Verification Tests: Data Trust, Source Transparency & Admin Curation."""


def _student_headers(client, uname: str) -> dict:
    r = client.post(
        "/api/auth/register",
        json={
            "name": f"StageC {uname}",
            "username": uname,
            "email": f"{uname}@example.com",
            "password": "StrongPassword!123",
            "grade_level": "12th",
            "stream": "MPC",
        },
    )
    assert r.status_code in (200, 201), r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


def _admin_headers(client) -> dict:
    r = client.post("/api/auth/demo", params={"portal": "admin"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_stage_c_college_trust_flags_and_null_honesty(client):
    """513 colleges are preserved, placeholder records are flagged unverified, and Stage C nulls remain None."""
    stats = client.get("/api/catalog/colleges/stats").json()
    assert stats["total"] == 513

    # Verify verified colleges vs unverified registry entries
    unverified_res = client.get("/api/catalog/colleges", params={"verification": "aicte_ugc_listed", "limit": 20})
    assert unverified_res.status_code == 200
    unverified = unverified_res.json()["colleges"]
    assert len(unverified) > 0
    for c in unverified:
        assert c["verification_status"] == "aicte_ugc_listed"
        assert c["fee_status"] in ("unverified", "unknown")
        assert c["placement_status"] in ("unverified", "unknown")
        assert c["ranking_year"] is None
        assert c["hostel_info"] is None
        assert c["scholarship_notes"] is None
        assert c["campus_facilities"] is None


def test_stage_c_neutral_college_sort_options(client):
    """Neutral sort orders (alphabetical, nirf, fee_low) work cleanly without errors."""
    alpha = client.get("/api/catalog/colleges", params={"sort": "alphabetical", "limit": 10})
    assert alpha.status_code == 200
    names = [c["name"] for c in alpha.json()["colleges"]]
    assert names == sorted(names)

    nirf = client.get("/api/catalog/colleges", params={"sort": "nirf", "limit": 10})
    assert nirf.status_code == 200
    assert len(nirf.json()["colleges"]) == 10

    fee_low = client.get("/api/catalog/colleges", params={"sort": "fee_low", "limit": 10})
    assert fee_low.status_code == 200
    assert len(fee_low.json()["colleges"]) == 10


def test_stage_c_admin_curation_and_rbac(client):
    """Admin can curate college Stage C fields & exam procedures/docs; students get 403; AuditLog records updates."""
    stud_h = _student_headers(client, "stagec_stud")
    adm_h = _admin_headers(client)

    # RBAC check: student blocked
    assert (
        client.patch(
            "/api/admin/colleges/1",
            json={"hostel_info": "Unauthorized edit attempt"},
            headers=stud_h,
        ).status_code
        == 403
    )

    # Dashboard reports Stage C missing-data metrics
    dash = client.get("/api/admin/dashboard", headers=adm_h)
    assert dash.status_code == 200
    dq = dash.json()["data_quality"]
    assert "missing_contact_info" in dq["colleges"]
    assert "missing_hostel_info" in dq["colleges"]
    assert "missing_ranking_year" in dq["colleges"]
    assert "missing_application_procedure" in dq["exams"]

    # Curate first college's Stage C details (read id dynamically)
    first_page = client.get("/api/catalog/colleges", params={"limit": 5}).json()["colleges"]
    assert len(first_page) > 0
    target_college = first_page[0]
    cid = target_college["id"]

    upd_c = client.patch(
        f"/api/admin/colleges/{cid}",
        json={
            "ranking_year": 2025,
            "hostel_info": "On-campus UG & PG hostels listed in prospectus",
            "scholarship_notes": "Merit waivers subject to university policy",
            "campus_facilities": "Central library, robotics labs, innovation hub",
        },
        headers=adm_h,
    )
    assert upd_c.status_code == 200, upd_c.text

    c1_list = client.get("/api/catalog/colleges", params={"q": target_college["name"]}).json()["colleges"]
    c1 = next(c for c in c1_list if c["id"] == cid)
    assert c1["ranking_year"] == 2025
    assert "prospectus" in (c1["hostel_info"] or "").lower()
    assert "merit" in (c1["scholarship_notes"] or "").lower()
    assert "robotics" in (c1["campus_facilities"] or "").lower()

    # Curate Exam #1 application procedure & required_documents
    exams_before = client.get("/api/catalog/exams").json()["exams"]
    ex1 = exams_before[0]
    upd_e = client.patch(
        f"/api/admin/exams/{ex1['id']}",
        json={
            "application_procedure": "Register on official NTA portal, upload photo/signature, pay online fee.",
            "required_documents": ["10th Marksheet", "Passport Photo", "Government Photo ID"],
        },
        headers=adm_h,
    )
    assert upd_e.status_code == 200, upd_e.text

    exams_after = client.get("/api/catalog/exams").json()["exams"]
    ex1_after = next(e for e in exams_after if e["id"] == ex1["id"])
    assert "nta portal" in (ex1_after["application_procedure"] or "").lower()
    assert ex1_after["required_documents"] == ["10th Marksheet", "Passport Photo", "Government Photo ID"]

    # Audit log contains both curation actions
    logs = client.get("/api/admin/audit-logs", params={"limit": 10}, headers=adm_h).json()["logs"]
    actions = {log["action"] for log in logs}
    assert "ADMIN_COLLEGE_UPDATE" in actions
    assert "ADMIN_EXAM_UPDATE" in actions

    # Clean up temporary Stage C test fields back to nullable state
    client.patch(
        f"/api/admin/colleges/{cid}",
        json={"ranking_year": None, "hostel_info": "", "scholarship_notes": "", "campus_facilities": ""},
        headers=adm_h,
    )
    client.patch(
        f"/api/admin/exams/{ex1['id']}",
        json={"application_procedure": "", "required_documents": []},
        headers=adm_h,
    )
