"""
Post-deployment live Gemini staging verification script for CareerAI.

Run ONLY against a deployed staging backend after GEMINI_API_KEY is configured
in Render Dashboard. Never hardcode credentials or API keys in this file.

Usage:
  STAGING_API_URL="https://careerai-api-staging.onrender.com" \
  STAGING_TEST_EMAIL="staging_student@example.edu" \
  STAGING_TEST_PASSWORD="<strong-test-password>" \
  python backend/scripts/test_gemini_staging.py
"""
import os
import sys
import httpx


def main() -> int:
    base_url = os.environ.get("STAGING_API_URL", "").strip().rstrip("/")
    email = os.environ.get("STAGING_TEST_EMAIL", "").strip()
    password = os.environ.get("STAGING_TEST_PASSWORD", "").strip()

    if not base_url or not email or not password:
        print(
            "Error: STAGING_API_URL, STAGING_TEST_EMAIL, and STAGING_TEST_PASSWORD env vars are required.",
            file=sys.stderr,
        )
        return 2

    with httpx.Client(base_url=base_url, timeout=30.0) as client:
        # 1. Health check
        health = client.get("/api/health")
        if health.status_code != 200:
            print(f"[FAILED] /api/health returned {health.status_code}")
            return 1
        h_json = health.json()
        print("Health:", h_json)
        if not h_json.get("gemini_configured"):
            print("[FAILED] gemini_configured is False on staging backend.")
            return 1

        # 2. Authenticate or register synthetic staging student
        login = client.post(
            "/api/auth/login",
            json={"identifier": email, "password": password, "portal": "student"},
        )
        if login.status_code == 401:
            reg = client.post(
                "/api/auth/register",
                json={
                    "username": email.split("@")[0][:30],
                    "email": email,
                    "password": password,
                    "name": "Staging Verification Student",
                },
            )
            if reg.status_code not in (200, 201):
                print(f"[FAILED] Synthetic registration failed: {reg.status_code} {reg.text}")
                return 1
            token = reg.json()["token"]
        elif login.status_code == 200:
            token = login.json()["token"]
        else:
            print(f"[FAILED] Login failed: {login.status_code} {login.text}")
            return 1

        # 3. Live Gemini counselor inference
        chat = client.post(
            "/api/student/chat",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "message": "Compare B.Tech CSE and B.Sc Data Science for an MPC student with 82% marks."
            },
        )
        if chat.status_code != 200:
            print(f"[FAILED] /api/student/chat returned {chat.status_code}: {chat.text}")
            return 1

        c_json = chat.json()
        provider = c_json.get("provider") or c_json.get("source") or ""
        reply = c_json.get("reply") or c_json.get("assistant_message", {}).get("content", "")
        print(f"Counselor provider: {provider}")
        print(f"Reply length: {len(reply)} chars")

        if "google-gemini:" not in provider:
            print(f"[FAILED] Expected live google-gemini provider, got: {provider}")
            return 1
        if "AIza" in reply:
            print("[FAILED] Potential API key pattern detected in counselor reply!")
            return 1

        # 4. Logout to verify clean session teardown
        client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
        print("[PASSED] Live Gemini staging inference verified cleanly.")
        return 0


if __name__ == "__main__":
    sys.exit(main())
