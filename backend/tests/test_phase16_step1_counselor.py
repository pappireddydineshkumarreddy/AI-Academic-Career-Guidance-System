"""Phase 16 Step 1 Regression Tests: Counselor Routing Accuracy (BiPC Alternatives, B.Com vs BBA, Career Prep, Class 10)."""

import asyncio
from app.services import gemini_advisor


def _ask(monkeypatch, msg: str, profile: dict, top_recs=None):
    monkeypatch.setattr(gemini_advisor.get_settings(), "GEMINI_API_KEY", "")
    latest_pred = {"top_recommendations": top_recs or []}
    return asyncio.run(
        gemini_advisor.generate_counselor_reply(
            message=msg,
            profile=profile,
            latest_prediction=latest_pred,
            history=[],
            eligible_exams=["NEET UG", "CUET UG"] if profile.get("stream") == "BiPC" else ["JEE Main", "GATE"],
            matched_scholarships=["Central Sector Scholarship (CSSS)"],
        )
    )


def test_bipc_alternatives_never_route_to_ai_ml(monkeypatch):
    bipc_profile = {"grade_level": "12th", "stream": "BiPC", "tenth_marks": 88, "twelfth_marks": 87, "budget_lpa_max": 3.5}
    bipc_preds = [
        {"slug": "healthcare-professional", "title": "Healthcare Professional", "confidence_pct": 100.0, "eligible": True},
        {"slug": "ai-ml-engineer", "title": "AI/ML Engineer", "confidence_pct": 0.0, "eligible": False},
    ]
    queries = [
        "I am a BiPC student interested in healthcare, what strong alternatives exist besides MBBS?",
        "What are good non-MBBS medical career alternatives after BiPC?",
        "Plan B options instead of MBBS in PCB",
    ]
    for q in queries:
        reply, _ = _ask(monkeypatch, q, bipc_profile, bipc_preds)
        low = reply.lower()
        assert "ai/ml engineer" not in low, (q, reply)
        for kw in ("bds", "bams", "bhms", "b.pharm", "nursing", "allied health", "biotechnology", "microbiology", "life sciences"):
            assert kw in low, (q, kw, reply)
        assert "no admission or cutoff eligibility is guaranteed" in low


def test_degree_comparison_wording_variations(monkeypatch):
    mec_profile = {"grade_level": "12th", "stream": "MEC", "tenth_marks": 85, "twelfth_marks": 85, "budget_lpa_max": 3.0}
    queries = [
        "Should I pursue B.Com or BBA for finance and management?",
        "B.Com vs BBA",
        "Compare B.Com and BBA",
        "Which degree should I choose?",
        "Which is better for me?",
    ]
    for q in queries:
        reply, _ = _ask(monkeypatch, q, mec_profile)
        low = reply.lower()
        assert "here is your grounded workspace summary" not in low, (q, reply)
        assert "b.com" in low and "bba" in low
        assert "curriculum" in low and "career opportunities" in low and "higher studies" in low
        assert "cost" in low and "suitability" in low


def test_career_preparation_routes_to_prep_not_exams(monkeypatch):
    ug_profile = {"grade_level": "Undergraduate", "stream": "MPC", "tenth_marks": 90, "twelfth_marks": 89, "budget_lpa_max": 3.5}
    ug_preds = [{"slug": "ai-ml-engineer", "title": "AI/ML Engineer", "confidence_pct": 65.0, "eligible": True, "missing_skills": ["PyTorch"]}]
    queries = [
        "How do I prepare projects, internships, ATS resume, and mock interviews for AI roles?",
        "Help me with job readiness, interview practice and skill development",
        "How should I prepare my resume and career preparation plan?",
    ]
    for q in queries:
        reply, _ = _ask(monkeypatch, q, ug_profile, ug_preds)
        low = reply.lower()
        assert "entrance examinations aligned" not in low, (q, reply)
        assert "/projects-internships" in low
        assert "/resume-interview" in low
        assert "mock interview" in low and "resume" in low


def test_class10_explain_prediction_avoids_class12_wording(monkeypatch):
    monkeypatch.setattr(gemini_advisor.get_settings(), "GEMINI_API_KEY", "")
    profile = {"grade_level": "10th", "stream": "MPC", "tenth_marks": 78, "twelfth_marks": 78, "math_score": 76, "biology_score": 74}
    rf = {
        "top_recommendations": [
            {"slug": "electronics-engineer", "title": "Electronics Engineer", "confidence_pct": 14.0, "missing_skills": ["Verilog"], "exams": ["JEE Main"]}
        ],
        "model_metadata": {"model_version": "rf-v2.1"},
    }
    txt, _ = asyncio.run(gemini_advisor.explain_prediction(profile, rf))
    assert "class 10 exploratory profile" in txt.lower()
    assert "(12th:" not in txt.lower()
