"""Phase 16 Step 2 Tests: Prediction Personalization, Class 10 Exploratory Mode, 0% Match Tagging & Low-Marks Eligibility."""

from app.ml.random_forest import predict_careers


def test_class10_exploratory_prediction_no_12th_cutoff_wording():
    res = predict_careers({
        "grade_level": "10th",
        "stream": "MPC",
        "tenth_marks": 78,
        "twelfth_marks": 78,
        "math_score": 76,
        "physics_score": 74,
        "chemistry_score": 72,
        "biology_score": 74,
        "cs_score": 70,
        "problem_solving": 7.0,
    })
    assert "Class 10 exploratory guidance" in res["uncertainty_warning"]
    for rec in res["top_recommendations"]:
        assert "12th" not in rec["eligibility_note"] or "Class 11–12" in rec["eligibility_note"]
        assert rec["eligibility_status"] != "eligible"  # exploratory 'probable' or 'uncertain', not finalized 12th eligibility


def test_zero_match_and_meaningful_match_flagging():
    bipc = predict_careers({
        "grade_level": "12th",
        "stream": "BiPC",
        "tenth_marks": 90,
        "twelfth_marks": 92,
        "math_score": 55,
        "physics_score": 82,
        "chemistry_score": 88,
        "biology_score": 96,
        "cs_score": 50,
        "problem_solving": 8.0,
        "interest_ratings": {"healthcare": 10, "ai": 1, "software": 1, "business": 1},
    })
    assert bipc["predicted_career"] == "Healthcare Professional"
    assert bipc["top_recommendations"][0]["is_meaningful_match"] is True
    for r in bipc["top_recommendations"]:
        if r["confidence_pct"] < 1.0:
            assert r["is_meaningful_match"] is False
            assert r["match_tier"] == "exploratory_low"
            assert "low similarity" in r["eligibility_note"].lower()


def test_all_streams_incomplete_and_low_marks_uncertainty():
    # Incomplete payload defaults neutrally instead of fabricating AI/MPC high scores
    inc = predict_careers({"stream": "Unknown", "grade_level": "12th"})
    assert inc["stream_supported"] is False
    assert inc["confidence_tier"] == "low_uncertain_fit"
    assert inc["model_metadata"]["model_version"] == "rf-v2.1"

    # Arts/Humanities & Diploma preserve stream limitation notice
    for st in ("Humanities", "Diploma"):
        out = predict_careers({"grade_level": "12th", "stream": st, "tenth_marks": 80, "twelfth_marks": 82})
        assert out["stream_supported"] is False
        assert "training limitation" in out["uncertainty_warning"].lower()

    # Low marks 47% profile triggers low_uncertain_fit + eligibility notice cleanly
    low = predict_careers({
        "grade_level": "12th",
        "stream": "MPC",
        "tenth_marks": 52,
        "twelfth_marks": 47,
        "math_score": 46,
        "physics_score": 45,
        "chemistry_score": 48,
        "biology_score": 45,
        "cs_score": 54,
        "problem_solving": 5.5,
    })
    assert low["confidence_tier"] == "low_uncertain_fit"
    assert "47.0%" in low["uncertainty_warning"]
    assert all(not r["eligible"] for r in low["top_recommendations"])


def test_low_marks_college_recommendation_aspirational_hint(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Step2 LowMarks",
            "username": "step2_lowmarks",
            "email": "step2_lowmarks@example.com",
            "password": "StrongPassword!123",
            "grade_level": "12th",
            "stream": "MPC",
        },
    )
    assert reg.status_code in (200, 201)
    h = {"Authorization": f"Bearer {reg.json()['token']}"}
    client.put(
        "/api/student/profile",
        json={
            "grade_level": "12th",
            "tenth_marks": 52.0,
            "twelfth_marks": 47.0,
            "stream": "MPC",
            "math_score": 46.0,
            "physics_score": 45.0,
            "chemistry_score": 48.0,
            "biology_score": 45.0,
            "cs_score": 54.0,
            "problem_solving": 5.5,
            "budget_lpa_max": 2.5,
            "skills": [],
            "interests": ["Software"],
            "higher_ed_preference": "Skill Track",
            "preferred_locations": [],
            "certificates": [],
        },
        headers=h,
    )
    recs = client.get("/api/catalog/colleges/recommend", headers=h)
    assert recs.status_code == 200
    cols = recs.json()["recommended_colleges"]
    assert len(cols) > 0
    for c in cols:
        assert c["eligibility_fit"] in ("aspirational", "exploratory")
        if any(k in c["name"].lower() for k in ("indian institute of technology", "national institute of technology", "bits ")):
            assert c["eligibility_fit"] == "aspirational"
