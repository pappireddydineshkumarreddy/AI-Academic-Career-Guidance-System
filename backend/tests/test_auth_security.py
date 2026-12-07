from datetime import datetime, timedelta, timezone
import jwt
from app.config import get_settings


def test_registration_duplicate_and_username_or_email_login(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Karthik Subramanian",
            "username": "karthik10",
            "email": "karthik@student.edu",
            "password": "securepass1",
            "grade_level": "10th",
            "stream": "MPC",
        },
    )
    assert reg.status_code == 201

    dup = client.post(
        "/api/auth/register",
        json={
            "name": "Karthik Two",
            "username": "karthik10",
            "email": "other@student.edu",
            "password": "securepass1",
        },
    )
    assert dup.status_code == 409

    # Login by username
    l1 = client.post("/api/auth/login", json={"identifier": "karthik10", "password": "securepass1", "portal": "student"})
    assert l1.status_code == 200

    # Login by email + Remember me gives longer expiry
    l2 = client.post(
        "/api/auth/login",
        json={"identifier": "karthik@student.edu", "password": "securepass1", "portal": "student", "remember_me": True},
    )
    assert l2.status_code == 200
    settings = get_settings()
    p1 = jwt.decode(l1.json()["token"], settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    p2 = jwt.decode(l2.json()["token"], settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    assert p2["exp"] > p1["exp"]


def test_invalid_expired_tampered_tokens_and_sql_injection(client):
    settings = get_settings()

    # Invalid / SQLi login rejected safely
    sqli = client.post("/api/auth/login", json={"identifier": "' OR 1=1 --", "password": "wrong", "portal": "student"})
    assert sqli.status_code == 401

    # Tampered token
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code == 401

    # Expired token
    expired = jwt.encode(
        {"sub": "1", "exp": int((datetime.now(timezone.utc) - timedelta(hours=1)).timestamp())},
        settings.JWT_SECRET,
        algorithm=settings.JWT_ALGORITHM,
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401

    # Malformed payload validation (10th marks > 100)
    demo = client.post("/api/auth/demo?portal=student").json()
    bad = client.put(
        "/api/student/profile",
        headers={"Authorization": f"Bearer {demo['token']}"},
        json={"tenth_marks": 150.0, "twelfth_marks": 90.0},
    )
    assert bad.status_code == 422


def test_rbac_separation_and_admin_reset_block_and_rate_limit(client):
    student_tok = client.post("/api/auth/demo?portal=student").json()["token"]
    admin_tok = client.post("/api/auth/demo?portal=admin").json()["token"]

    # Student blocked from admin endpoints
    assert client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {student_tok}"}).status_code == 403
    assert client.post("/api/admin/ml/retrain", headers={"Authorization": f"Bearer {student_tok}"}).status_code == 403

    # Admin blocked from student-only mutation endpoints
    assert (
        client.post(
            "/api/student/tickets",
            headers={"Authorization": f"Bearer {admin_tok}"},
            json={"category": "query", "subject": "Test", "message": "Admin cannot file student ticket"},
        ).status_code
        == 403
    )

    # Unauthenticated forgot-password blocked for admin
    assert (
        client.post("/api/auth/forgot-password", json={"identifier": "admin", "new_password": "newpassword1"}).status_code
        == 403
    )

    # Rate limit triggers 429 on repeated login attempts
    statuses = []
    for _ in range(26):
        r = client.post("/api/auth/login", json={"identifier": "nobody", "password": "wrong", "portal": "student"})
        statuses.append(r.status_code)
    assert 429 in statuses


def test_production_safety_headers_demo_block_and_password_change(client, monkeypatch):
    from app.config import Settings

    # Production config rejects default JWT_SECRET, wildcard CORS, and ALLOW_DEMO_MODE=True
    for bad_kwargs in [
        {"ENVIRONMENT": "production", "ALLOW_DEMO_MODE": False, "JWT_SECRET": "short"},
        {"ENVIRONMENT": "production", "ALLOW_DEMO_MODE": False, "JWT_SECRET": "a" * 40, "CORS_ORIGINS": "*"},
        {"ENVIRONMENT": "production", "ALLOW_DEMO_MODE": True, "JWT_SECRET": "a" * 40, "CORS_ORIGINS": "https://app.example.com"},
    ]:
        try:
            Settings(**bad_kwargs).validate_production_safety()
            assert False, f"Expected RuntimeError for {bad_kwargs}"
        except RuntimeError:
            pass

    # Valid production config passes
    prod = Settings(
        ENVIRONMENT="production",
        ALLOW_DEMO_MODE=False,
        JWT_SECRET="x" * 48,
        CORS_ORIGINS="https://careerai.example.com",
    )
    prod.validate_production_safety()

    # Security response headers present on API responses
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.headers.get("x-content-type-options") == "nosniff"
    assert h.headers.get("x-frame-options") == "DENY"

    # Demo & unauthenticated forgot-password blocked in production mode
    monkeypatch.setattr(get_settings(), "ENVIRONMENT", "production")
    monkeypatch.setattr(get_settings(), "ALLOW_DEMO_MODE", False)
    assert client.post("/api/auth/demo?portal=admin").status_code == 403
    assert client.post("/api/auth/forgot-password", json={"identifier": "karthik10", "new_password": "newpassword1"}).status_code == 403

    # Authenticated password change requires valid current_password
    monkeypatch.setattr(get_settings(), "ENVIRONMENT", "development")
    monkeypatch.setattr(get_settings(), "ALLOW_DEMO_MODE", True)
    tok = client.post("/api/auth/login", json={"identifier": "karthik10", "password": "securepass1", "portal": "student"}).json()["token"]
    hdrs = {"Authorization": f"Bearer {tok}"}
    assert client.post("/api/auth/change-password", headers=hdrs, json={"current_password": "wrong", "new_password": "newsecure1"}).status_code == 401
    assert client.post("/api/auth/change-password", headers=hdrs, json={"current_password": "securepass1", "new_password": "newsecure1"}).status_code == 200
