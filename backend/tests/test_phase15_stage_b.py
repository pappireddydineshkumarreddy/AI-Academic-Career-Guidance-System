"""Phase 15 Stage B Verification Tests: Counselor Scenarios, ML Uncertainty & Mocked Gemini Retry."""

import asyncio
from app.ml.random_forest import predict_careers
from app.services import gemini_advisor


def test_counselor_covers_all_14_student_personas(monkeypatch):
    monkeypatch.setattr(gemini_advisor.get_settings(), "GEMINI_API_KEY", "")

    cases = [
        # 1. Class 10 stream selection (must NOT get hijacked by "next")
        (
            "10th_stream_choice",
            {"grade_level": "10th", "stream": "MPC", "tenth_marks": 82, "twelfth_marks": 0, "budget_lpa_max": 2.0},
            None,
            "I just finished Class 10th. What stream should I choose next?",
            ["mpc", "bipc", "mec", "diploma"],
        ),
        # 2. Class 12 MPC
        (
            "12th_mpc",
            {"grade_level": "12th", "stream": "MPC", "tenth_marks": 90, "twelfth_marks": 91, "budget_lpa_max": 3.0},
            None,
            "Which engineering colleges should I shortlist?",
            ["iits/nits", "ai recommended"],
        ),
        # 3. PCB / BiPC
        (
            "12th_bipc",
            {"grade_level": "12th", "stream": "PCB", "tenth_marks": 89, "twelfth_marks": 88, "budget_lpa_max": 2.0},
            {"top_recommendations": [{"slug": "healthcare-professional", "title": "Healthcare Professional", "confidence_pct": 88, "degrees": ["MBBS"], "missing_skills": ["Diagnostics"]}]},
            "Which colleges fit my PCB medical background?",
            ["neet", "gmcs", "biotech"],
        ),
        # 4. Commerce
        (
            "commerce",
            {"grade_level": "12th", "stream": "Commerce", "tenth_marks": 84, "twelfth_marks": 85, "budget_lpa_max": 2.0},
            None,
            "Which colleges fit my Commerce background?",
            ["cuet ug", "commerce", "finance"],
        ),
        # 5. Arts / Humanities
        (
            "arts_humanities",
            {"grade_level": "12th", "stream": "Arts", "tenth_marks": 85, "twelfth_marks": 86, "budget_lpa_max": 1.5},
            None,
            "I am from Arts / Humanities stream after 12th. What careers fit me?",
            ["cuet ug", "clat", "law", "limitation"],
        ),
        # 6. Diploma
        (
            "diploma",
            {"grade_level": "Diploma", "stream": "Diploma", "tenth_marks": 78, "twelfth_marks": 76, "budget_lpa_max": 1.5},
            None,
            "I am finishing Class 10th and exploring Polytechnic Diploma options.",
            ["diploma", "lateral entry"],
        ),
        # 7. Low marks (47% PCM)
        (
            "low_marks_47",
            {"grade_level": "12th", "stream": "PCM", "tenth_marks": 52, "twelfth_marks": 47, "budget_lpa_max": 1.2},
            None,
            "My 12th PCM marks are only 47%. What backup options do I have?",
            ["47.0%", "bca", "state", "improvement"],
        ),
        # 8. Uncertain interests
        (
            "uncertain_interests",
            {"grade_level": "12th", "stream": "MPC", "tenth_marks": 76, "twelfth_marks": 75, "budget_lpa_max": 2.5},
            None,
            "I am confused and unsure what career interests me.",
            ["career comparison", "project", "plan-b"],
        ),
        # 9. Limited budget / low income
        (
            "limited_budget",
            {"grade_level": "12th", "stream": "BiPC", "tenth_marks": 88, "twelfth_marks": 86, "budget_lpa_max": 0.8},
            {"top_recommendations": [{"slug": "healthcare-professional", "title": "Healthcare Professional", "confidence_pct": 89, "degrees": ["MBBS"], "missing_skills": ["Clinical Lab"]}]},
            "My budget is 0.8 LPA and I cannot afford private MBBS fees. Help with scholarships.",
            ["government", "neet", "b.sc nursing", "nsp"],
        ),
        # 10. Alternative Plan-B careers
        (
            "plan_b",
            {"grade_level": "12th", "stream": "MPC", "tenth_marks": 85, "twelfth_marks": 84, "budget_lpa_max": 3.0},
            {"top_recommendations": [{"slug": "ai-ml-engineer", "title": "AI/ML Engineer", "confidence_pct": 62}, {"slug": "data-scientist", "title": "Data Scientist", "confidence_pct": 21}]},
            "What are alternative Plan-B careers besides AI/ML?",
            ["plan-b", "data scientist", "career comparison"],
        ),
        # 11. Degree comparison
        (
            "degree_compare",
            {"grade_level": "12th", "stream": "Commerce", "tenth_marks": 80, "twelfth_marks": 82, "budget_lpa_max": 1.8},
            None,
            "Compare B.Com vs BBA Finance degrees for me.",
            ["b.com", "bba", "ca", "course comparison"],
        ),
        # 12. Higher education (UG -> PG)
        (
            "higher_ed_pg",
            {"grade_level": "Undergraduate", "stream": "MPC", "tenth_marks": 85, "twelfth_marks": 84, "budget_lpa_max": 4.0},
            None,
            "What entrance exams after B.Tech should I write for M.Tech or MBA?",
            ["gate", "cat", "gre"],
        ),
        # 13. Entrance exams
        (
            "entrance_exams",
            {"grade_level": "12th", "stream": "MPC", "tenth_marks": 88, "twelfth_marks": 87, "budget_lpa_max": 3.0},
            None,
            "Which entrance exams should I prepare for?",
            ["entrance exam", "app tracker"],
        ),
        # 14. Scholarships
        (
            "scholarships",
            {"grade_level": "12th", "stream": "MPC", "tenth_marks": 91, "twelfth_marks": 92, "budget_lpa_max": 2.0},
            None,
            "How can I find matching scholarships?",
            ["scholarship", "fee", "nsp"],
        ),
    ]

    for label, prof, pred, prompt, expected_any in cases:
        reply, prov = asyncio.run(gemini_advisor.generate_counselor_reply(prompt, prof, pred))
        assert "fallback" in prov
        low = reply.lower()
        assert any(tok in low for tok in expected_any), f"Scenario {label} missed expected context: {reply}"


def test_ml_uncertainty_thresholds_and_supported_vs_unsupported_streams():
    # Uncertain flat ratings -> low_uncertain_fit + explicit warning
    flat_res = predict_careers(
        {
            "stream": "MPC",
            "tenth_marks": 75,
            "twelfth_marks": 75,
            "math_score": 75,
            "physics_score": 75,
            "chemistry_score": 75,
            "biology_score": 60,
            "cs_score": 75,
            "problem_solving": 5.0,
            "interest_ratings": {
                k: 5.0
                for k in ("ai", "data", "software", "cloud", "security", "analytics", "business", "mechanical", "electronics", "civil", "healthcare", "finance")
            },
        }
    )
    assert flat_res["stream_supported"] is True
    assert flat_res["confidence_tier"] == "low_uncertain_fit"
    assert "low confidence separation" in flat_res["uncertainty_warning"].lower()
    assert "synthetic" in flat_res["model_honesty_disclosure"].lower()

    # Unsupported Arts stream -> explicit stream_limitation in uncertainty_warning
    arts_res = predict_careers(
        {
            "stream": "Arts",
            "tenth_marks": 86,
            "twelfth_marks": 87,
            "math_score": 55,
            "physics_score": 45,
            "chemistry_score": 45,
            "biology_score": 50,
            "cs_score": 60,
            "problem_solving": 8.0,
        }
    )
    assert arts_res["stream_supported"] is False
    assert "humanities" in arts_res["stream_limitation"].lower()
    assert "humanities" in arts_res["uncertainty_warning"].lower()


def test_gemini_retry_on_503_and_live_key_disclosure(monkeypatch):
    # Verify retry logic succeeds cleanly when 1st call returns 503 and 2nd returns 200
    calls = {"count": 0}

    class MockRetry503Client:
        def __init__(self, *a, **kw):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def post(self, url, headers=None, json=None):
            calls["count"] += 1
            assert headers.get("x-goog-api-key") == "mock-retry-key"
            assert "mock-retry-key" not in url

            class Resp:
                def __init__(self, code, data):
                    self.status_code = code
                    self._data = data

                def json(self):
                    return self._data

            if calls["count"] == 1:
                return Resp(503, {})
            return Resp(200, {"candidates": [{"content": {"parts": [{"text": "Recovered on retry!"}]}}]})

    monkeypatch.setattr(gemini_advisor.get_settings(), "GEMINI_API_KEY", "mock-retry-key")
    monkeypatch.setattr(gemini_advisor.httpx, "AsyncClient", MockRetry503Client)
    txt, prov = asyncio.run(gemini_advisor._call_gemini_api("sys", "usr"))
    assert calls["count"] == 2
    assert txt == "Recovered on retry!"
    assert prov.startswith("google-gemini:")
