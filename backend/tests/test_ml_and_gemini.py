import asyncio
from collections import Counter
import httpx
import numpy as np
from sklearn.model_selection import train_test_split
from app.ml.random_forest import generate_balanced_dataset, get_model_bundle, predict_careers
from app.services import gemini_advisor


def test_random_forest_split_leakage_and_metrics(client):
    X, y = generate_balanced_dataset()
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    tr_set = {tuple(np.round(r, 6)) for r in X_tr}
    te_set = {tuple(np.round(r, 6)) for r in X_te}
    assert len(tr_set & te_set) == 0
    assert set(Counter(y_te).values()) == {80}

    _, meta = get_model_bundle()
    assert meta["training_samples"] == 4800
    assert meta["test_samples"] == 960
    assert len(meta["classes"]) == 12
    assert len(meta["confusion_matrix"]) == 12
    assert meta["macro_precision"] > 90.0
    assert meta["macro_recall"] > 90.0
    assert meta["macro_f1"] > 90.0


def test_random_forest_predictions_and_eligibility():
    bipc_res = predict_careers(
        {
            "stream": "BiPC",
            "tenth_marks": 90,
            "twelfth_marks": 91,
            "math_score": 60,
            "physics_score": 82,
            "chemistry_score": 88,
            "biology_score": 96,
            "cs_score": 52,
            "problem_solving": 8.0,
            "skills": ["Biology", "Diagnostics"],
            "interest_ratings": {"healthcare": 9.8, "ai": 2.0},
        }
    )
    assert bipc_res["predicted_career"] == "Healthcare Professional"
    assert abs(sum(bipc_res["probabilities"].values()) - 100.0) < 0.5

    # MPC student should be flagged ineligible for Healthcare MBBS/BiPC track
    mpc_res = predict_careers(
        {
            "stream": "MPC",
            "tenth_marks": 92,
            "twelfth_marks": 92,
            "math_score": 95,
            "physics_score": 90,
            "chemistry_score": 85,
            "biology_score": 45,
            "cs_score": 96,
            "problem_solving": 9.0,
            "skills": ["Python", "SQL"],
            "interest_ratings": {"ai": 9.8},
        }
    )
    assert mpc_res["predicted_career"] == "AI/ML Engineer"
    healthcare_entry = [r for r in mpc_res["all_ranked"] if r["slug"] == "healthcare-professional"][0]
    assert healthcare_entry["eligible"] is False


def test_gemini_fallback_and_mocked_provider_responses(monkeypatch):
    # 1. Missing API key -> honest grounded fallback
    monkeypatch.setattr(gemini_advisor.get_settings(), "GEMINI_API_KEY", "")
    text, prov = asyncio.run(
        gemini_advisor.generate_counselor_reply("What about KARE?", {"stream": "MPC", "twelfth_marks": 90}, None)
    )
    assert "Kalasalingam" in text
    assert "fallback" in prov

    # 2. Mocked HTTP 200 Gemini success
    class MockSuccessClient:
        def __init__(self, *a, **kw):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def post(self, url, headers=None, json=None):
            assert "secret-gemini-key" not in url
            assert headers is not None and headers.get("x-goog-api-key") == "secret-gemini-key"

            class Resp:
                status_code = 200

                def json(self):
                    return {"candidates": [{"content": {"parts": [{"text": "Mocked Gemini explanation"}]}}]}

            return Resp()

    monkeypatch.setattr(gemini_advisor.get_settings(), "GEMINI_API_KEY", "secret-gemini-key")
    monkeypatch.setattr(gemini_advisor.httpx, "AsyncClient", MockSuccessClient)
    ok_text, ok_prov = asyncio.run(
        gemini_advisor.generate_counselor_reply("Explain my career", {"stream": "MPC"}, None)
    )
    assert ok_text == "Mocked Gemini explanation"
    assert ok_prov.startswith("google-gemini:")

    # 3. Mocked HTTP 429 rate limit
    class Mock429Client(MockSuccessClient):
        async def post(self, url, headers=None, json=None):
            class Resp:
                status_code = 429

            return Resp()

    monkeypatch.setattr(gemini_advisor.httpx, "AsyncClient", Mock429Client)
    r429_text, r429_prov = asyncio.run(
        gemini_advisor.generate_counselor_reply("Explain", {"stream": "MPC"}, None)
    )
    assert "rate limited" in r429_prov
    assert "secret-gemini-key" not in r429_text

    # 4. Mocked timeout
    class MockTimeoutClient(MockSuccessClient):
        async def post(self, url, headers=None, json=None):
            raise httpx.TimeoutException("timed out")

    monkeypatch.setattr(gemini_advisor.httpx, "AsyncClient", MockTimeoutClient)
    to_text, to_prov = asyncio.run(
        gemini_advisor.generate_counselor_reply("Explain", {"stream": "MPC"}, None)
    )
    assert "timeout" in to_prov
    assert "secret-gemini-key" not in to_text

    # 5. Mocked invalid response
    class MockBadJsonClient(MockSuccessClient):
        async def post(self, url, headers=None, json=None):
            class Resp:
                status_code = 200

                def json(self):
                    return {"unexpected": []}

            return Resp()

    monkeypatch.setattr(gemini_advisor.httpx, "AsyncClient", MockBadJsonClient)
    bad_text, bad_prov = asyncio.run(
        gemini_advisor.generate_counselor_reply("Explain", {"stream": "MPC"}, None)
    )
    assert "invalid response" in bad_prov
