"""Phase 15 Stage A Verification Tests: Security Headers, Rate Limits, Stream Aliases & Eligibility."""

import asyncio
from app.ml.random_forest import normalize_stream, predict_careers
from app.services import gemini_advisor


def _student_headers(client, uname: str):
    r = client.post(
        "/api/auth/register",
        json={
            "name": f"StageA {uname}",
            "username": uname,
            "email": f"{uname}@example.com",
            "password": "StrongPassword!123",
            "grade_level": "12th",
            "stream": "MPC",
        },
    )
    assert r.status_code in (200, 201), r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_gemini_api_key_sent_exclusively_in_header(monkeypatch):
    seen = {}

    class MockHeaderCheckClient:
        def __init__(self, *a, **kw):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def post(self, url, headers=None, json=None):
            seen["url"] = url
            seen["headers"] = headers or {}

            class Resp:
                status_code = 200

                def json(self):
                    return {"candidates": [{"content": {"parts": [{"text": "Header-auth verified."}]}}]}

            return Resp()

    monkeypatch.setattr(gemini_advisor.get_settings(), "GEMINI_API_KEY", "super-secret-stage-a-key")
    monkeypatch.setattr(gemini_advisor.httpx, "AsyncClient", MockHeaderCheckClient)
    txt, prov = asyncio.run(gemini_advisor._call_gemini_api("sys", "usr"))
    assert txt == "Header-auth verified."
    assert prov.startswith("google-gemini:")
    assert "super-secret-stage-a-key" not in seen["url"]
    assert "?key=" not in seen["url"]
    assert seen["headers"].get("x-goog-api-key") == "super-secret-stage-a-key"


def test_student_ai_endpoints_rate_limiting(client):
    h_chat = _student_headers(client, "p15a_chat")
    for idx in range(30):
        res = client.post("/api/student/chat", json={"message": f"ping {idx}"}, headers=h_chat)
        assert res.status_code == 201, res.text
    blocked_chat = client.post("/api/student/chat", json={"message": "too fast"}, headers=h_chat)
    assert blocked_chat.status_code == 429
    assert "too many requests" in blocked_chat.json()["detail"].lower()

    # Different student should NOT be blocked by p15a_chat's bucket
    h_other = _student_headers(client, "p15a_other")
    assert client.post("/api/student/chat", json={"message": "hello"}, headers=h_other).status_code == 201

    pred_payload = {
        "grade_level": "12th",
        "tenth_marks": 88,
        "twelfth_marks": 89,
        "stream": "MPC",
        "math_score": 90,
        "physics_score": 85,
        "chemistry_score": 82,
        "biology_score": 55,
        "cs_score": 90,
        "problem_solving": 8.0,
        "include_gemini_explanation": False,
    }
    for _ in range(25):
        r = client.post("/api/student/predict", json=pred_payload, headers=h_other)
        assert r.status_code == 201, r.text
    assert client.post("/api/student/predict", json=pred_payload, headers=h_other).status_code == 429

    h_iv = _student_headers(client, "p15a_iv")
    iv_payload = {"career_slug": "software-developer", "interview_type": "technical"}
    for _ in range(20):
        r = client.post("/api/student/mock-interviews/generate", json=iv_payload, headers=h_iv)
        assert r.status_code == 201, r.text
    assert client.post("/api/student/mock-interviews/generate", json=iv_payload, headers=h_iv).status_code == 429


def test_stream_alias_mapping_and_no_silent_mpc_coercion():
    assert normalize_stream("PCM")[:3] == ("MPC", 0.0, True)
    assert normalize_stream("PCB")[:3] == ("BiPC", 1.0, True)
    assert normalize_stream("Commerce")[:3] == ("MEC", 2.0, True)
    assert normalize_stream("Arts")[:3] == ("Humanities", 4.0, False)
    assert normalize_stream("Humanities")[:3] == ("Humanities", 4.0, False)
    assert normalize_stream("Diploma")[:3] == ("Diploma", 5.0, False)
    assert normalize_stream("Vocational")[:3] == ("Vocational", 6.0, False)
    assert normalize_stream("PCMB", biology_score=92, math_score=80)[:3] == ("BiPC", 1.0, True)
    assert normalize_stream("PCMB", biology_score=70, math_score=95)[:3] == ("MPC", 0.0, True)

    canon, code, supported, note = normalize_stream("CustomUnknownTrack")
    assert canon == "Unknown"
    assert supported is False
    assert code != 0.0
    assert "Unrecognized stream" in note


def test_eligibility_consistency_across_all_streams_and_marks():
    scenarios = [
        ("PCM", 89.0),
        ("PCB", 88.0),
        ("Commerce", 82.0),
        ("Arts", 87.0),
        ("Humanities", 85.0),
        ("Diploma", 78.0),
        ("Vocational", 75.0),
        ("MPC", 47.0),
        ("BiPC", 66.0),
        ("UnknownStream", 90.0),
    ]
    for stream, marks in scenarios:
        res = predict_careers(
            {
                "stream": stream,
                "tenth_marks": marks,
                "twelfth_marks": marks,
                "math_score": 82,
                "physics_score": 80,
                "chemistry_score": 78,
                "biology_score": 80 if stream in ("PCB", "BiPC") else 55,
                "cs_score": 80,
                "problem_solving": 8.0,
            }
        )
        for rec in res["all_ranked"]:
            assert rec["eligibility_status"] in ("eligible", "probable", "uncertain", "ineligible")
            if rec["eligible"] is False:
                assert not rec["eligibility_note"].lower().startswith("eligible"), (
                    f"Contradictory note for stream={stream}, slug={rec['slug']}: {rec['eligibility_note']}"
                )
            else:
                assert rec["eligibility_status"] in ("eligible", "probable")
                assert "final admission depends" in rec["eligibility_note"].lower() or "confirm" in rec["eligibility_note"].lower()
